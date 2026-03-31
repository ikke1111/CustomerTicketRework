// @ts-check
/// <reference path="../../@types/servicenow/fluent/ScriptInclude/index.js" />

var AttachmentInterceptUtil = Class.create();

AttachmentInterceptUtil.prototype = Object.extendsObject(AbstractAjaxProcessor, {

    /**
     * Moves a sys_attachment record from a ticket to a target interaction.
     * If no interaction sys_id is supplied a new bare interaction is created
     * to act as the attachment container, then linked back to the source ticket.
     *
     * Called by the Phase 3 UI Action when the agent confirms "Share with customer?"
     *
     * @param {string} strAttachmentSysId  - sys_id of the attachment to move
     * @param {string} strTicketSysId      - sys_id of the source ticket
     * @param {string} strInteractionSysId - Target interaction sys_id, or '' to auto-create
     * @returns {string} sys_id of the target interaction, or '' on failure
     */
    moveAttachmentToInteraction: function(strAttachmentSysId, strTicketSysId, strInteractionSysId) {
        var grAttachment = new GlideRecord('sys_attachment');
        if (!grAttachment.get(strAttachmentSysId)) {
            gs.warn(
                'AttachmentInterceptUtil.moveAttachmentToInteraction: attachment not found: ' +
                strAttachmentSysId,
                'x_24109_customerti'
            );
            return '';
        }

        var strTargetSysId = String(strInteractionSysId || '');

        if (!strTargetSysId) {
            strTargetSysId = this._createContainerInteraction(
                strTicketSysId,
                grAttachment.file_name.toString()
            );

            if (!strTargetSysId) {
                return '';
            }
        }

        // Reparent the attachment — updating table_name + table_sys_id moves it
        // to the interaction record without copying the binary content.
        grAttachment.table_name = 'interaction';
        grAttachment.table_sys_id = strTargetSysId;
        grAttachment.update();

        gs.info(
            'AttachmentInterceptUtil: moved attachment=' + strAttachmentSysId +
            ' to interaction=' + strTargetSysId,
            'x_24109_customerti'
        );

        return strTargetSysId;
    },

    /**
     * Creates a minimal Interaction record to hold a shared attachment
     * and links it to the source ticket as a direct relationship.
     *
     * @param {string} strTicketSysId - sys_id of the source ticket
     * @param {string} strFileName    - Original filename (used as body placeholder)
     * @returns {string} sys_id of the new interaction, or '' on failure
     */
    _createContainerInteraction: function(strTicketSysId, strFileName) {
        var grInteraction = new GlideRecord('interaction');
        grInteraction.initialize();
        grInteraction.u_direction = 'outgoing';
        grInteraction.u_type = 'information';
        grInteraction.u_customer_scope = 'general';
        grInteraction.u_body = String(strFileName);

        var strInteractionSysId = grInteraction.insert();

        if (!strInteractionSysId) {
            gs.error(
                'AttachmentInterceptUtil._createContainerInteraction: insert failed for ticket=' +
                strTicketSysId,
                'x_24109_customerti'
            );
            return '';
        }

        var grRel = new GlideRecord('x_24109_customerti_interaction_ticket_rel');
        grRel.initialize();
        grRel.u_interaction = strInteractionSysId;
        grRel.u_ticket = strTicketSysId;
        grRel.u_link_type = 'direct';
        grRel.insert();

        return strInteractionSysId;
    },

    /**
     * Returns JSON array of attachments on a ticket that have not yet been
     * moved to an interaction (i.e., still parented to the ticket record).
     * Used by the "Share Attachment" UI Action to populate the agent prompt.
     *
     * Called via GlideAjax from the client.
     *
     * @returns {string} JSON: [{sys_id, file_name, content_type, size_bytes}, ...]
     */
    getUnsharedAttachments: function() {
        var strTicketSysId = this.getParameter('sysparm_ticket_sys_id');
        var strTicketTable = this.getParameter('sysparm_ticket_table');

        if (!strTicketSysId || !strTicketTable) {
            return '[]';
        }

        var arrAttachments = [];
        var grAttachment = new GlideRecord('sys_attachment');
        grAttachment.addQuery('table_name', strTicketTable);
        grAttachment.addQuery('table_sys_id', strTicketSysId);
        grAttachment.setLimit(50);
        grAttachment.query();

        while (grAttachment.next()) {
            arrAttachments.push({
                sys_id:       grAttachment.sys_id.toString(),
                file_name:    grAttachment.file_name.toString(),
                content_type: grAttachment.content_type.toString(),
                size_bytes:   Number(grAttachment.size_bytes.toString()) || 0,
            });
        }

        return JSON.stringify(arrAttachments);
    },

    /**
     * Returns true when strTableName is one of the managed ticket tables.
     * Used by callers that need to gate logic before invoking this util.
     *
     * @param {string} strTableName
     * @returns {boolean}
     */
    isTicketTable: function(strTableName) {
        var arrTicketTables = [
            'sn_customerservice_case',
            'incident',
            'sc_request',
            'sc_req_item',
            'sc_task',
            'change_request',
            'change_task',
            'wm_order',
        ];
        return arrTicketTables.indexOf(String(strTableName)) !== -1;
    },

    type: 'AttachmentInterceptUtil',
});
