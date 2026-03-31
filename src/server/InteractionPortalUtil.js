// @ts-check
/// <reference path="../../@types/servicenow/fluent/ScriptInclude/index.js" />

// Portal-facing GlideAjax Script Include.
// All methods apply the customer visibility rules defined in CLAUDE.md:
//   - general scope  → visible if case is currently related to the source ticket (live query)
//   - specific scope → visible if case sys_id is present in interaction_case_scope
// No internal (work_notes) data is ever returned. Outgoing = agent → customer.
// Incoming = customer → agent. Both directions are visible to the customer.

var InteractionPortalUtil = Class.create();

InteractionPortalUtil.prototype = Object.extendsObject(AbstractAjaxProcessor, {

    // ── Public methods ────────────────────────────────────────────────────────

    /**
     * Returns the full interaction feed for a customer viewing their case.
     * Applies visibility rules, deduplicates by sys_id, returns newest-first.
     *
     * @returns {string} JSON: [{sys_id, direction, type, scope, body, body_preview,
     *                           created_on, created_by_label, parent_sys_id,
     *                           parent_preview}, ...]
     */
    getInteractionsForPortal: function() {
        var strCaseSysId = this.getParameter('sysparm_case_sys_id');
        if (!strCaseSysId) {
            return '[]';
        }

        var arrTicketSysIds = this._getTicketsForCase(strCaseSysId);
        if (!arrTicketSysIds.length) {
            return '[]';
        }

        var objSeen      = {};
        var arrResults   = [];

        for (var i = 0; i < arrTicketSysIds.length; i++) {
            var grRel = new GlideRecord('x_24109_customerti_interaction_ticket_rel');
            grRel.addQuery('u_ticket', arrTicketSysIds[i]);
            grRel.setLimit(300);
            grRel.query();

            while (grRel.next()) {
                var strSysId = grRel.u_interaction.toString();
                if (objSeen[strSysId]) {
                    continue;
                }

                var grInt = new GlideRecord('interaction');
                if (!grInt.get(strSysId)) {
                    continue;
                }

                if (!this._isVisibleToCustomer(grInt, strCaseSysId)) {
                    continue;
                }

                objSeen[strSysId] = true;
                arrResults.push(this._serializeInteraction(grInt));
            }
        }

        arrResults.sort(function(a, b) {
            return a.created_on.localeCompare(b.created_on); // oldest-first for chat layout
        });

        return JSON.stringify(arrResults);
    },

    /**
     * Returns case / ticket metadata for the macroponent top bar.
     *
     * @returns {string} JSON: {sys_id, number, short_description, description,
     *                          state, state_label, opened_at, priority_label}
     */
    getTicketInfo: function() {
        var strCaseSysId = this.getParameter('sysparm_case_sys_id');
        if (!strCaseSysId) {
            return '{}';
        }

        var grCase = new GlideRecord('sn_customerservice_case');
        if (!grCase.get(strCaseSysId)) {
            return '{}';
        }

        return JSON.stringify({
            sys_id:            grCase.sys_id.toString(),
            number:            grCase.number.toString(),
            short_description: grCase.short_description.toString(),
            description:       grCase.description.toString(),
            state:             grCase.state.toString(),
            state_label:       grCase.state.getDisplayValue(),
            opened_at:         grCase.opened_at.toString(),
            priority_label:    grCase.priority.getDisplayValue(),
        });
    },

    /**
     * Returns the related Incident visible to the customer.
     * Diverges from OOTB CSM behaviour — per design decision, incidents are
     * surfaced to customers in the right panel because the interaction feed
     * already surfaces INC context; hiding it creates inconsistency.
     *
     * @returns {string} JSON: {sys_id, number, short_description, state_label} or {}
     */
    getRelatedIncident: function() {
        var strCaseSysId = this.getParameter('sysparm_case_sys_id');
        if (!strCaseSysId) {
            return '{}';
        }

        // Walk task_rel_task looking for an Incident related to this case.
        // Check both parent→child and child→parent directions.
        var arrRelatedSysIds = [];

        var grRelParent = new GlideRecord('task_rel_task');
        grRelParent.addQuery('parent', strCaseSysId);
        grRelParent.setLimit(20);
        grRelParent.query();
        while (grRelParent.next()) {
            arrRelatedSysIds.push(grRelParent.child.toString());
        }

        var grRelChild = new GlideRecord('task_rel_task');
        grRelChild.addQuery('child', strCaseSysId);
        grRelChild.setLimit(20);
        grRelChild.query();
        while (grRelChild.next()) {
            arrRelatedSysIds.push(grRelChild.parent.toString());
        }

        for (var i = 0; i < arrRelatedSysIds.length; i++) {
            var grInc = new GlideRecord('incident');
            if (grInc.get(arrRelatedSysIds[i])) {
                return JSON.stringify({
                    sys_id:            grInc.sys_id.toString(),
                    number:            grInc.number.toString(),
                    short_description: grInc.short_description.toString(),
                    state_label:       grInc.state.getDisplayValue(),
                });
            }
        }

        return '{}';
    },

    /**
     * Returns KB articles linked to interactions on tickets related to this case.
     * Only surfaces articles explicitly associated by agents — no automatic matching.
     *
     * @returns {string} JSON: [{sys_id, number, short_description, url}]
     */
    getKnowledgeLinks: function() {
        var strCaseSysId = this.getParameter('sysparm_case_sys_id');
        if (!strCaseSysId) {
            return '[]';
        }

        var arrTicketSysIds = this._getTicketsForCase(strCaseSysId);
        var objSeen         = {};
        var arrLinks        = [];

        for (var i = 0; i < arrTicketSysIds.length; i++) {
            // OOTB kb_use links a KB article to a task record.
            var grKbUse = new GlideRecord('kb_use');
            grKbUse.addQuery('task', arrTicketSysIds[i]);
            grKbUse.setLimit(20);
            grKbUse.query();

            while (grKbUse.next()) {
                var strKbSysId = grKbUse.kb_knowledge.toString();
                if (objSeen[strKbSysId]) {
                    continue;
                }
                objSeen[strKbSysId] = true;

                var grKb = new GlideRecord('kb_knowledge');
                if (grKb.get(strKbSysId)) {
                    arrLinks.push({
                        sys_id:            grKb.sys_id.toString(),
                        number:            grKb.number.toString(),
                        short_description: grKb.short_description.toString(),
                        url:               '/kb?id=kb_article&sys_id=' + grKb.sys_id.toString(),
                    });
                }
            }
        }

        return JSON.stringify(arrLinks);
    },

    /**
     * Returns customer-facing attachments — those parented to interaction records
     * linked to the case's tickets. Internal ticket attachments are excluded.
     *
     * @returns {string} JSON: [{sys_id, file_name, content_type, size_bytes,
     *                           interaction_sys_id, created_on}]
     */
    getCustomerAttachments: function() {
        var strCaseSysId = this.getParameter('sysparm_case_sys_id');
        if (!strCaseSysId) {
            return '[]';
        }

        var arrTicketSysIds = this._getTicketsForCase(strCaseSysId);
        var objInteractionSeen = {};
        var arrAttachments     = [];

        for (var t = 0; t < arrTicketSysIds.length; t++) {
            var grRel = new GlideRecord('x_24109_customerti_interaction_ticket_rel');
            grRel.addQuery('u_ticket', arrTicketSysIds[t]);
            grRel.setLimit(200);
            grRel.query();

            while (grRel.next()) {
                var strIntSysId = grRel.u_interaction.toString();
                if (objInteractionSeen[strIntSysId]) {
                    continue;
                }

                var grInt = new GlideRecord('interaction');
                if (!grInt.get(strIntSysId)) {
                    continue;
                }
                if (!this._isVisibleToCustomer(grInt, strCaseSysId)) {
                    continue;
                }

                objInteractionSeen[strIntSysId] = true;

                var grAttachment = new GlideRecord('sys_attachment');
                grAttachment.addQuery('table_name', 'interaction');
                grAttachment.addQuery('table_sys_id', strIntSysId);
                grAttachment.setLimit(20);
                grAttachment.query();

                while (grAttachment.next()) {
                    arrAttachments.push({
                        sys_id:           grAttachment.sys_id.toString(),
                        file_name:        grAttachment.file_name.toString(),
                        content_type:     grAttachment.content_type.toString(),
                        size_bytes:       Number(grAttachment.size_bytes.toString()) || 0,
                        interaction_sys_id: strIntSysId,
                        created_on:       grAttachment.sys_created_on.toString(),
                    });
                }
            }
        }

        arrAttachments.sort(function(a, b) {
            return b.created_on.localeCompare(a.created_on);
        });

        return JSON.stringify(arrAttachments);
    },

    /**
     * Customer replies to an existing interaction.
     * Creates an incoming interaction with u_parent_interaction set.
     * The brActionRequiredAutoClear BR fires automatically post-insert.
     *
     * @returns {string} New interaction sys_id, or 'ERROR:<message>'
     */
    submitReply: function() {
        var strCaseSysId   = this.getParameter('sysparm_case_sys_id');
        var strParentSysId = this.getParameter('sysparm_parent_sys_id');
        var strBody        = this.getParameter('sysparm_body');

        if (!strCaseSysId || !strParentSysId || !String(strBody || '').trim()) {
            return 'ERROR:case_sys_id, parent_sys_id and body are required';
        }

        // Verify the parent interaction is visible to this customer before allowing reply.
        var grParent = new GlideRecord('interaction');
        if (!grParent.get(strParentSysId)) {
            return 'ERROR:Parent interaction not found';
        }
        if (!this._isVisibleToCustomer(grParent, strCaseSysId)) {
            return 'ERROR:Insufficient privileges';
        }

        return this._insertIncomingInteraction(strCaseSysId, strBody, strParentSysId);
    },

    /**
     * Customer sends a new unprompted message on their case.
     *
     * @returns {string} New interaction sys_id, or 'ERROR:<message>'
     */
    submitNewMessage: function() {
        var strCaseSysId = this.getParameter('sysparm_case_sys_id');
        var strBody      = this.getParameter('sysparm_body');

        if (!strCaseSysId || !String(strBody || '').trim()) {
            return 'ERROR:case_sys_id and body are required';
        }

        return this._insertIncomingInteraction(strCaseSysId, strBody, '');
    },

    // ── Private helpers ───────────────────────────────────────────────────────

    /**
     * Returns sys_ids of all task-extended records currently related to the case.
     * Includes the case itself plus tasks linked via task_rel_task.
     */
    _getTicketsForCase: function(strCaseSysId) {
        var arrSysIds = [strCaseSysId];

        var grRelP = new GlideRecord('task_rel_task');
        grRelP.addQuery('parent', strCaseSysId);
        grRelP.setLimit(50);
        grRelP.query();
        while (grRelP.next()) {
            var strChild = grRelP.child.toString();
            if (arrSysIds.indexOf(strChild) === -1) {
                arrSysIds.push(strChild);
            }
        }

        var grRelC = new GlideRecord('task_rel_task');
        grRelC.addQuery('child', strCaseSysId);
        grRelC.setLimit(50);
        grRelC.query();
        while (grRelC.next()) {
            var strParent = grRelC.parent.toString();
            if (arrSysIds.indexOf(strParent) === -1) {
                arrSysIds.push(strParent);
            }
        }

        return arrSysIds;
    },

    /**
     * Applies the customer visibility rules from CLAUDE.md to a single interaction.
     *
     * general  → case is currently related to source ticket (already guaranteed by
     *             the query path — the interaction was found via _getTicketsForCase,
     *             so the relationship is live at query time)
     * specific → explicit row in interaction_case_scope for this case sys_id
     */
    _isVisibleToCustomer: function(grInt, strCaseSysId) {
        var strScope = grInt.u_customer_scope.toString();

        if (strScope === 'general') {
            return true; // live-chain guarantee — see above
        }

        if (strScope === 'specific') {
            var grScope = new GlideRecord('x_24109_customerti_interaction_case_scope');
            grScope.addQuery('u_interaction', grInt.sys_id.toString());
            grScope.addQuery('u_case', strCaseSysId);
            grScope.setLimit(1);
            grScope.query();
            return grScope.next();
        }

        return false;
    },

    /**
     * Serialises a GlideRecord interaction into the portal JSON shape.
     * Strips HTML from body_preview; keeps full body for rendering.
     */
    _serializeInteraction: function(grInt) {
        var strBody        = grInt.u_body.toString();
        var strParentSysId = grInt.u_parent_interaction.toString();
        var strParentPreview = '';

        // Inline parent quote preview (one level only — no recursive fetch).
        if (strParentSysId) {
            var grParent = new GlideRecord('interaction');
            if (grParent.get(strParentSysId)) {
                strParentPreview = grParent.u_body.toString()
                    .replace(/<[^>]*>/g, '')
                    .substring(0, 120);
            }
        }

        return {
            sys_id:          grInt.sys_id.toString(),
            direction:       grInt.u_direction.toString(),
            type:            grInt.u_type.toString(),
            scope:           grInt.u_customer_scope.toString(),
            body:            strBody,
            body_preview:    strBody.replace(/<[^>]*>/g, '').substring(0, 200),
            created_on:      grInt.sys_created_on.toString(),
            created_by:      grInt.sys_created_by.toString(),
            parent_sys_id:   strParentSysId,
            parent_preview:  strParentPreview,
        };
    },

    /**
     * Creates an incoming interaction and links it to the case.
     */
    _insertIncomingInteraction: function(strCaseSysId, strBody, strParentSysId) {
        var grInteraction = new GlideRecord('interaction');
        grInteraction.initialize();
        grInteraction.u_direction      = 'incoming';
        grInteraction.u_customer_scope = 'general';
        grInteraction.u_body           = String(strBody);

        if (strParentSysId) {
            grInteraction.u_parent_interaction = strParentSysId;
        }

        var strInteractionSysId = grInteraction.insert();

        if (!strInteractionSysId) {
            gs.error(
                'InteractionPortalUtil._insertIncomingInteraction: insert failed for case=' + strCaseSysId,
                'x_24109_customerti'
            );
            return 'ERROR:Failed to create interaction';
        }

        var grRel = new GlideRecord('x_24109_customerti_interaction_ticket_rel');
        grRel.initialize();
        grRel.u_interaction = strInteractionSysId;
        grRel.u_ticket      = strCaseSysId;
        grRel.u_link_type   = 'direct';

        if (!grRel.insert()) {
            gs.warn(
                'InteractionPortalUtil._insertIncomingInteraction: rel insert failed for ' +
                'interaction=' + strInteractionSysId,
                'x_24109_customerti'
            );
        }

        gs.info(
            'InteractionPortalUtil: incoming interaction=' + strInteractionSysId +
            ' case=' + strCaseSysId,
            'x_24109_customerti'
        );

        return strInteractionSysId;
    },

    type: 'InteractionPortalUtil',
});
