// @ts-check
/// <reference path="../../@types/servicenow/fluent/ScriptInclude/index.js" />

var InteractionAjaxUtil = Class.create();

InteractionAjaxUtil.prototype = Object.extendsObject(AbstractAjaxProcessor, {

    // ── Role guard ────────────────────────────────────────────────────────────

    _hasAccess: function() {
        return gs.hasRoleExact('sn_customerservice.agent') ||
               gs.hasRoleExact('itil') ||
               gs.hasRoleExact('admin');
    },

    // ── Public methods ────────────────────────────────────────────────────────

    /**
     * Creates a full interaction record with its ticket relationship and,
     * when scope = specific, the per-case scope rows.
     *
     * Called by the "New Interaction" UI Action client script via GlideAjax.
     * This is the sole authoritative write path for agent-authored interactions.
     *
     * @returns {string} New interaction sys_id, or 'ERROR:<message>'
     */
    createInteractionWithLinks: function() {
        if (!this._hasAccess()) {
            return 'ERROR:Insufficient privileges';
        }

        const strTicketSysId = this.getParameter('sysparm_ticket_sys_id');
        const strDirection   = this.getParameter('sysparm_direction')    || 'outgoing';
        const strType        = this.getParameter('sysparm_type')         || 'information';
        const strScope       = this.getParameter('sysparm_scope')        || 'general';
        const strBody        = this.getParameter('sysparm_body')         || '';
        const strCaseSysIds  = this.getParameter('sysparm_case_sys_ids') || '';
        const strParentSysId = this.getParameter('sysparm_parent_sys_id') || '';

        if (!strTicketSysId || !strBody.trim()) {
            return 'ERROR:ticket_sys_id and body are required';
        }

        const grInteraction = new GlideRecord('interaction');
        grInteraction.initialize();
        grInteraction.u_direction = strDirection;

        // u_type is only meaningful for outgoing interactions.
        if (strDirection === 'outgoing') {
            grInteraction.u_type = strType;
        }

        grInteraction.u_customer_scope = strScope;
        grInteraction.u_body = String(strBody);

        if (strParentSysId) {
            grInteraction.u_parent_interaction = strParentSysId;
        }

        const strInteractionSysId = grInteraction.insert();

        if (!strInteractionSysId) {
            gs.error(
                'InteractionAjaxUtil.createInteractionWithLinks: interaction insert failed for ticket=' + strTicketSysId,
                'x_24109_customerti'
            );
            return 'ERROR:Failed to create interaction record';
        }

        // Always create a direct ticket relationship.
        this._insertTicketRel(strInteractionSysId, strTicketSysId, 'direct');

        // If scope is specific, create one case-scope row per supplied case sys_id.
        if (strScope === 'specific' && strCaseSysIds) {
            const arrCaseSysIds = strCaseSysIds.split(',');
            for (let i = 0; i < arrCaseSysIds.length; i++) {
                const strCaseSysId = arrCaseSysIds[i].trim();
                if (strCaseSysId) {
                    this._insertCaseScope(strInteractionSysId, strCaseSysId);
                }
            }
        }

        gs.info(
            'InteractionAjaxUtil: interaction created=' + strInteractionSysId + ' ticket=' + strTicketSysId,
            'x_24109_customerti'
        );

        return strInteractionSysId;
    },

    /**
     * Returns JSON array of cases reachable from the given ticket.
     * Used to populate the case picker when u_customer_scope = specific.
     *
     * Walk logic:
     *   - If the ticket itself is a case, that case is included.
     *   - All cases that reference the ticket via their parent field are included.
     *   - Deduplication is applied by sys_id before return.
     *
     * @returns {string} JSON: [{sys_id, number, short_description}, ...]
     */
    getCasesForTicket: function() {
        if (!this._hasAccess()) {
            return '[]';
        }

        const strTicketSysId  = this.getParameter('sysparm_ticket_sys_id');
        const strTicketTable  = this.getParameter('sysparm_ticket_table');

        if (!strTicketSysId) {
            return '[]';
        }

        const objSeen  = {};
        const arrCases = [];

        const fnPush = function(grCase) {
            const strSysId = grCase.sys_id.toString();
            if (objSeen[strSysId]) {
                return;
            }
            objSeen[strSysId] = true;
            arrCases.push({
                sys_id:            strSysId,
                number:            grCase.number.toString(),
                short_description: grCase.short_description.toString(),
            });
        };

        // If the ticket is itself a case, include it directly.
        if (strTicketTable === 'sn_customerservice_case') {
            const grSelf = new GlideRecord('sn_customerservice_case');
            if (grSelf.get(strTicketSysId)) {
                fnPush(grSelf);
            }
        }

        // Cases whose parent points at this ticket.
        const grChildCases = new GlideRecord('sn_customerservice_case');
        grChildCases.addQuery('parent', strTicketSysId);
        grChildCases.setLimit(100);
        grChildCases.query();
        while (grChildCases.next()) {
            fnPush(grChildCases);
        }

        // Cases related via the M2M ticket rel table (chain walk — one level).
        const grRels = new GlideRecord('x_24109_customerti_interaction_ticket_rel');
        grRels.addQuery('u_ticket', strTicketSysId);
        grRels.setLimit(200);
        grRels.query();
        while (grRels.next()) {
            const strRelatedTicketSysId = grRels.u_ticket.toString();
            if (strRelatedTicketSysId === strTicketSysId) {
                continue;
            }
            const grRelCase = new GlideRecord('sn_customerservice_case');
            grRelCase.addQuery('parent', strRelatedTicketSysId);
            grRelCase.setLimit(50);
            grRelCase.query();
            while (grRelCase.next()) {
                fnPush(grRelCase);
            }
        }

        return JSON.stringify(arrCases);
    },

    /**
     * Returns paginated JSON of interactions linked to a ticket, newest first.
     * Used by the chain timeline related list and any client-side feed refresh.
     *
     * @returns {string} JSON: [{sys_id, direction, type, scope, body_preview, created_on}, ...]
     */
    getInteractionsForTicket: function() {
        if (!this._hasAccess()) {
            return '[]';
        }

        const strTicketSysId = this.getParameter('sysparm_ticket_sys_id');
        const intLimit       = Number(this.getParameter('sysparm_limit')) || 50;

        if (!strTicketSysId) {
            return '[]';
        }

        const arrResults = [];
        const objSeen    = {};

        const grRel = new GlideRecord('x_24109_customerti_interaction_ticket_rel');
        grRel.addQuery('u_ticket', strTicketSysId);
        grRel.setLimit(intLimit);
        grRel.query();

        while (grRel.next()) {
            const strSysId = grRel.u_interaction.toString();
            if (objSeen[strSysId]) {
                continue;
            }
            objSeen[strSysId] = true;

            const grInt = new GlideRecord('interaction');
            if (!grInt.get(strSysId)) {
                continue;
            }

            // Truncate body preview to 200 characters — strip HTML first.
            const strFullBody = grInt.u_body.toString();
            const strPreview  = strFullBody.replace(/<[^>]*>/g, '').substring(0, 200);

            arrResults.push({
                sys_id:       strSysId,
                direction:    grInt.u_direction.toString(),
                type:         grInt.u_type.toString(),
                scope:        grInt.u_customer_scope.toString(),
                body_preview: strPreview,
                created_on:   grInt.sys_created_on.toString(),
                created_by:   grInt.sys_created_by.toString(),
                parent:       grInt.u_parent_interaction.toString(),
            });
        }

        // Sort newest-first (string ISO date sort is stable for ServiceNow format).
        arrResults.sort(function(a, b) {
            return b.created_on.localeCompare(a.created_on);
        });

        return JSON.stringify(arrResults);
    },

    /**
     * Links an already-saved interaction to a ticket.
     * Called by the "New Interaction" UI Action callback after GlideModalForm saves
     * the interaction record — the form itself doesn't know the source ticket sys_id.
     *
     * @returns {string} 'ok' or 'ERROR:<message>'
     */
    linkToTicket: function() {
        if (!this._hasAccess()) {
            return 'ERROR:Insufficient privileges';
        }

        const strInteractionSysId = this.getParameter('sysparm_interaction_sys_id');
        const strTicketSysId      = this.getParameter('sysparm_ticket_sys_id');

        if (!strInteractionSysId || !strTicketSysId) {
            return 'ERROR:interaction_sys_id and ticket_sys_id are required';
        }

        this._insertTicketRel(strInteractionSysId, strTicketSysId, 'direct');

        gs.info(
            'InteractionAjaxUtil.linkToTicket: linked interaction=' +
            strInteractionSysId + ' ticket=' + strTicketSysId,
            'x_24109_customerti'
        );

        return 'ok';
    },

    // ── Private helpers ───────────────────────────────────────────────────────

    _insertTicketRel: function(strInteractionSysId, strTicketSysId, strLinkType) {
        const grRel = new GlideRecord('x_24109_customerti_interaction_ticket_rel');
        grRel.initialize();
        grRel.u_interaction = strInteractionSysId;
        grRel.u_ticket      = strTicketSysId;
        grRel.u_link_type   = strLinkType || 'direct';

        if (!grRel.insert()) {
            gs.warn(
                'InteractionAjaxUtil._insertTicketRel: insert failed interaction=' +
                strInteractionSysId + ' ticket=' + strTicketSysId,
                'x_24109_customerti'
            );
        }
    },

    _insertCaseScope: function(strInteractionSysId, strCaseSysId) {
        const grScope = new GlideRecord('x_24109_customerti_interaction_case_scope');
        grScope.initialize();
        grScope.u_interaction = strInteractionSysId;
        grScope.u_case        = strCaseSysId;

        if (!grScope.insert()) {
            gs.warn(
                'InteractionAjaxUtil._insertCaseScope: insert failed interaction=' +
                strInteractionSysId + ' case=' + strCaseSysId,
                'x_24109_customerti'
            );
        }
    },

    type: 'InteractionAjaxUtil',
});
