import '@servicenow/sdk/global';

// ─────────────────────────────────────────────────────────────────────────────
// Form view, list layout, and formatter configuration
//
// NOTE: The now-sdk does not export a Form() factory in this version (4.5.0).
// The Form type exists internally but is not publicly exported from
// @servicenow/sdk/core. These must be configured manually in Studio or via
// the ServiceNow UI Designer.
//
// Form view: x_24109_customerti_interaction_agent on interaction table
//   Section 1 "Interaction Details":
//     Left:  u_direction, u_customer_scope
//     Right: u_type, u_parent_interaction
//     Full:  u_body
//   Section 2 "Linked Cases":
//     Related list: x_24109_customerti_interaction_case_scope.u_interaction
//
// List layout: sys_created_on, sys_created_by, u_direction, u_type,
//              u_customer_scope, u_body (truncated); order by sys_created_on DESC
//
// Task formatter: x_24109_customerti_chain_timeline on task table
//   Related list: x_24109_customerti_interaction_ticket_rel.u_ticket
// ─────────────────────────────────────────────────────────────────────────────

// This file intentionally contains no SDK artifact exports.
// See inline documentation above for manual configuration steps.
export {};
