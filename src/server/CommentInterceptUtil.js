// @ts-check
/// <reference path="../../@types/servicenow/fluent/ScriptInclude/index.js" />

var CommentInterceptUtil = Class.create();

CommentInterceptUtil.prototype = Object.extendsObject(AbstractAjaxProcessor, {

    /**
     * Creates an Interaction record from an intercepted comment and links it
     * to the source ticket. Called by the comment safety-net Business Rule.
     *
     * The created interaction is:
     *   direction = outgoing, type = information, scope = general
     * Agents can update type/scope after the fact from the workspace form.
     *
     * @param {string} strTicketTable - Table name the comment was posted on
     * @param {string} strTicketSysId - sys_id of the source ticket record
     * @param {string} strBody        - Original comment text
     * @returns {string} sys_id of the new interaction, or empty string on failure
     */
    createInteractionFromComment: function(strTicketTable, strTicketSysId, strBody) {
        var grInteraction = new GlideRecord('interaction');
        grInteraction.initialize();
        grInteraction.u_direction = 'outgoing';
        grInteraction.u_type = 'information';
        grInteraction.u_customer_scope = 'general';
        grInteraction.u_body = String(strBody);

        var strInteractionSysId = grInteraction.insert();

        if (!strInteractionSysId) {
            gs.error(
                'CommentInterceptUtil.createInteractionFromComment: insert failed for ticket=' +
                strTicketSysId,
                'x_24109_customerti'
            );
            return '';
        }

        this._linkInteractionToTicket(strInteractionSysId, strTicketSysId, 'direct');

        gs.info(
            'CommentInterceptUtil: comment redirected to interaction=' +
            strInteractionSysId + ' ticket=' + strTicketSysId,
            'x_24109_customerti'
        );

        return strInteractionSysId;
    },

    /**
     * Creates a row in x_24109_customerti_interaction_ticket_rel.
     *
     * @param {string} strInteractionSysId
     * @param {string} strTicketSysId
     * @param {string} strLinkType - 'direct' | 'chain_inherited'
     */
    _linkInteractionToTicket: function(strInteractionSysId, strTicketSysId, strLinkType) {
        var grRel = new GlideRecord('x_24109_customerti_interaction_ticket_rel');
        grRel.initialize();
        grRel.u_interaction = strInteractionSysId;
        grRel.u_ticket = strTicketSysId;
        grRel.u_link_type = strLinkType || 'direct';

        var strRelSysId = grRel.insert();

        if (!strRelSysId) {
            gs.warn(
                'CommentInterceptUtil._linkInteractionToTicket: rel insert failed for ' +
                'interaction=' + strInteractionSysId + ' ticket=' + strTicketSysId,
                'x_24109_customerti'
            );
        }
    },

    type: 'CommentInterceptUtil',
});
