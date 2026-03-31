import '@servicenow/sdk/global';
import { BusinessRule } from '@servicenow/sdk/core';

// ─────────────────────────────────────────────────────────────────────────────
// BR 1 — Comment safety net
// Table: sys_journal_field | When: before insert
// ─────────────────────────────────────────────────────────────────────────────
export const brCommentSafetyNet = BusinessRule({
    $id: 'x_24109_customerti_comment_safety_net',
    name: 'x_24109_customerti_comment_safety_net',
    table: 'sys_journal_field',
    when: 'before',
    action: ['insert'],
    active: true,
    order: 100,
    condition: "current.element == 'comments'",
    script: `
(function executeRule(current, previous) {
    const arrTicketTables = [
        'sn_customerservice_case', 'incident', 'sc_request',
        'sc_req_item', 'sc_task', 'change_request', 'change_task', 'wm_order',
    ];

    const strTableName = current.name.toString();

    if (arrTicketTables.indexOf(strTableName) === -1) {
        return;
    }

    const interceptUtil = new CommentInterceptUtil();
    const strInteractionSysId = interceptUtil.createInteractionFromComment(
        strTableName,
        current.element_id.toString(),
        current.value.toString()
    );

    if (strInteractionSysId) {
        gs.addInfoMessage('Comment redirected to Interaction ' + strInteractionSysId + '.');
    } else {
        gs.warn(
            'x_24109_customerti brCommentSafetyNet: createInteractionFromComment returned empty ' +
            'for table=' + strTableName + ' element_id=' + current.element_id.toString(),
            'x_24109_customerti'
        );
    }

    current.setAbortAction(true);
})(current, previous);
`,
});

// ─────────────────────────────────────────────────────────────────────────────
// BR 2 — Attachment intercept
// Table: sys_attachment | When: after insert
// ─────────────────────────────────────────────────────────────────────────────
export const brAttachmentIntercept = BusinessRule({
    $id: 'x_24109_customerti_attachment_intercept',
    name: 'x_24109_customerti_attachment_intercept',
    table: 'sys_attachment',
    when: 'after',
    action: ['insert'],
    active: true,
    order: 100,
    condition: "current.table_name != 'interaction'",
    script: `
(function executeRule(current, previous) {
    const arrTicketTables = [
        'sn_customerservice_case', 'incident', 'sc_request',
        'sc_req_item', 'sc_task', 'change_request', 'change_task', 'wm_order',
    ];

    const strTableName = current.table_name.toString();

    if (arrTicketTables.indexOf(strTableName) === -1) {
        return;
    }

    gs.eventQueue(
        'x_24109_customerti.attachment_uploaded',
        current,
        current.table_name.toString(),
        current.table_sys_id.toString()
    );
})(current, previous);
`,
});

// ─────────────────────────────────────────────────────────────────────────────
// BR 3 — Action-required auto-clear
// Table: interaction | When: after insert
// ─────────────────────────────────────────────────────────────────────────────
export const brActionRequiredAutoClear = BusinessRule({
    $id: 'x_24109_customerti_action_required_auto_clear',
    name: 'x_24109_customerti_action_required_auto_clear',
    table: 'interaction',
    when: 'after',
    action: ['insert'],
    active: true,
    order: 100,
    condition: "current.u_parent_interaction != '' && current.u_direction == 'incoming'",
    script: `
(function executeRule(current, previous) {
    if (current.u_parent_interaction.nil()) {
        return;
    }
    if (current.u_direction.toString() !== 'incoming') {
        return;
    }

    const grParent = new GlideRecord('interaction');
    if (!grParent.get(current.u_parent_interaction.toString())) {
        gs.warn(
            'x_24109_customerti brActionRequiredAutoClear: parent interaction not found: ' +
            current.u_parent_interaction.toString(),
            'x_24109_customerti'
        );
        return;
    }

    if (grParent.u_type.toString() === 'call_to_action' &&
        grParent.u_direction.toString() === 'outgoing') {
        grParent.u_type = 'information';
        grParent.update();
    }
})(current, previous);
`,
});
