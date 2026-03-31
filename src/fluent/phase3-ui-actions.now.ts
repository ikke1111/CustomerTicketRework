import '@servicenow/sdk/global';
import { UiAction } from '@servicenow/sdk/core';

// ─────────────────────────────────────────────────────────────────────────────
// UI Action 1 — New Interaction
// Table: task (inherited by all ticket subtypes)
// ─────────────────────────────────────────────────────────────────────────────
export const uiActionNewInteraction = UiAction({
    $id: 'x_24109_customerti_new_interaction',
    name: 'x_24109_customerti_new_interaction',
    table: 'task',
    active: true,
    order: 100,
    condition: "(gs.hasRoleExact('sn_customerservice.agent') || gs.hasRoleExact('itil') || gs.hasRoleExact('admin')) && ['sn_customerservice_case','incident','sc_request','sc_req_item','sc_task','change_request','change_task','wm_order'].indexOf(current.sys_class_name.toString()) !== -1",
    form: { showButton: true },
    client: { isClient: true },
    workspace: {
        isConfigurableWorkspace: true,
        showFormButtonV2: true,
        clientScriptV2: `
function onClickNewInteraction() {
    const strTicketSysId = g_form.getUniqueValue();
    const strTicketTable = g_form.getTableName();

    const strQuery = 'u_direction=outgoing^u_customer_scope=general^u_type=information';

    const gModal = new GlideModalForm(
        'New Interaction',
        'interaction',
        function onSaved(strAction, strInteractionSysId) {
            if (!strInteractionSysId || strInteractionSysId === '-1') {
                return;
            }

            const ga = new GlideAjax('InteractionAjaxUtil');
            ga.addParam('sysparm_name',               'linkToTicket');
            ga.addParam('sysparm_interaction_sys_id', strInteractionSysId);
            ga.addParam('sysparm_ticket_sys_id',      strTicketSysId);
            ga.getXMLAnswer(function() {
                location.reload();
            });
        }
    );

    gModal.setPreference('sysparm_query', strQuery);
    gModal.setPreference('sysparm_view',  'x_24109_customerti_interaction_agent');
    gModal.render();
}
`,
    },
});

// ─────────────────────────────────────────────────────────────────────────────
// UI Action 2 — Share Attachment
// Table: task (inherited by all ticket subtypes)
// ─────────────────────────────────────────────────────────────────────────────
export const uiActionShareAttachment = UiAction({
    $id: 'x_24109_customerti_share_attachment',
    name: 'x_24109_customerti_share_attachment',
    table: 'task',
    active: true,
    order: 200,
    condition: "gs.hasRoleExact('sn_customerservice.agent') || gs.hasRoleExact('itil') || gs.hasRoleExact('admin')",
    form: { showButton: true },
    client: { isClient: true },
    workspace: {
        isConfigurableWorkspace: true,
        showFormButtonV2: true,
        clientScriptV2: `
function onClickShareAttachment() {
    const strTicketSysId = g_form.getUniqueValue();
    const strTicketTable = g_form.getTableName();

    const gaFetch = new GlideAjax('AttachmentInterceptUtil');
    gaFetch.addParam('sysparm_name',          'getUnsharedAttachments');
    gaFetch.addParam('sysparm_ticket_sys_id', strTicketSysId);
    gaFetch.addParam('sysparm_ticket_table',  strTicketTable);
    gaFetch.getXMLAnswer(function(strAnswer) {
        let arrAttachments = [];
        try {
            arrAttachments = JSON.parse(strAnswer);
        } catch (e) {
            g_form.addErrorMessage('Could not load attachments.');
            return;
        }

        if (!arrAttachments.length) {
            g_form.addInfoMessage('No unshared attachments found on this ticket.');
            return;
        }

        const strFileList = arrAttachments.map(function(a) { return a.file_name; }).join('\\n');
        const boolConfirm = confirm('Share the following attachment(s) with the customer?\\n\\n' + strFileList);

        if (!boolConfirm) {
            return;
        }

        let intPending = arrAttachments.length;

        arrAttachments.forEach(function(objAttachment) {
            const gaMove = new GlideAjax('AttachmentInterceptUtil');
            gaMove.addParam('sysparm_name',               'moveAttachmentToInteraction');
            gaMove.addParam('sysparm_attachment_sys_id',  objAttachment.sys_id);
            gaMove.addParam('sysparm_ticket_sys_id',      strTicketSysId);
            gaMove.addParam('sysparm_interaction_sys_id', '');
            gaMove.getXMLAnswer(function(strResult) {
                intPending--;
                if (!strResult || strResult.indexOf('ERROR') === 0) {
                    g_form.addErrorMessage('Failed to share attachment: ' + objAttachment.file_name);
                }
                if (intPending === 0) {
                    g_form.clearMessages();
                    g_form.addInfoMessage('Attachment(s) shared with customer.');
                    location.reload();
                }
            });
        });
    });
}
`,
    },
});

// ─────────────────────────────────────────────────────────────────────────────
// UI Action 3 — Mark Action Required (manual reset)
// Table: interaction | Server-side
// ─────────────────────────────────────────────────────────────────────────────
export const uiActionMarkActionRequired = UiAction({
    $id: 'x_24109_customerti_mark_action_required',
    name: 'x_24109_customerti_mark_action_required',
    table: 'interaction',
    active: true,
    order: 100,
    condition: "current.u_direction == 'outgoing' && current.u_type == 'information'",
    form: { showButton: true },
    script: `
current.u_type = 'call_to_action';
current.update();
`,
});

// ─────────────────────────────────────────────────────────────────────────────
// UI Action 4 — Clear Action Required (manual clear)
// Table: interaction | Server-side
// ─────────────────────────────────────────────────────────────────────────────
export const uiActionClearActionRequired = UiAction({
    $id: 'x_24109_customerti_clear_action_required',
    name: 'x_24109_customerti_clear_action_required',
    table: 'interaction',
    active: true,
    order: 200,
    condition: "current.u_direction == 'outgoing' && current.u_type == 'call_to_action'",
    form: { showButton: true },
    script: `
current.u_type = 'information';
current.update();
`,
});
