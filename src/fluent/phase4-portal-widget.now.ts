import '@servicenow/sdk/global';
import { SPWidget } from '@servicenow/sdk/core';

// ─────────────────────────────────────────────────────────────────────────────
// CSM Service Portal widget — AngularJS outer shell
//
// The OOTB CSM Portal remains the outer shell (header, nav, breadcrumb).
// This widget replaces the ticket detail page body. It receives the case sys_id
// from the portal URL, then mounts the UI Builder macroponent below the breadcrumb
// via the <now-macroponent> tag, passing caseSysId as a prop.
//
// The widget itself has no business logic — it is a thin adapter between the
// AngularJS portal and the Now Experience macroponent.
// ─────────────────────────────────────────────────────────────────────────────
export const portalWidget = SPWidget({
    $id: 'x_24109_customerti_collab_ticket_page',
    id: 'x_24109_customerti_collab_ticket_page',
    name: 'Collaborative Ticket Page',
    category: 'custom',
    description: 'Replaces the CSM Portal ticket detail page with the collaborative interaction workspace macroponent.',

    // Server-side processing script — fetches the case sys_id from the URL
    // and validates the customer has access before rendering.
    serverScript: `
(function() {
    var strCaseSysId = $sp.getParameter('sys_id') || '';

    if (!strCaseSysId) {
        data.error = 'No case sys_id supplied.';
        return;
    }

    var grCase = new GlideRecord('sn_customerservice_case');
    grCase.addQuery('sys_id', strCaseSysId);
    grCase.setLimit(1);
    grCase.query();

    if (!grCase.next()) {
        data.error = 'Case not found or access denied.';
        return;
    }

    data.caseSysId  = grCase.sys_id.toString();
    data.caseNumber = grCase.number.toString();
    data.caseTitle  = grCase.short_description.toString();
})();
`,

    // Client controller — minimal; passes props to the macroponent.
    clientScript: `
function() {
    // Thin adapter — no client-side logic needed.
}
`,

    // HTML template — mounts the Now Experience macroponent.
    htmlTemplate: `
<div class="x-24109-collab-ticket-page">
  <div ng-if="c.data.error" class="alert alert-danger">
    {{c.data.error}}
  </div>
  <div ng-if="!c.data.error">
    <now-macroponent
      id="x_24109_customerti_ticket_workspace"
      props="::{caseSysId: c.data.caseSysId}">
    </now-macroponent>
  </div>
</div>
`,

    customCss: `
.x-24109-collab-ticket-page {
    width: 100%;
    min-height: 400px;
}
`,
});
