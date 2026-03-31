import '@servicenow/sdk/global';
import { Acl } from '@servicenow/sdk/core';

// ACL: block comment writes on the task table (and all subtypes via inheritance).
// Targets the comments field at the semantic level rather than the sys_journal_field
// storage table. Covers case, incident, sc_request, sc_req_item, sc_task,
// change_request, change_task, wm_order — any task subtype — automatically.
//
// Admins retain write access for break-glass scenarios.
// All other authenticated users are denied — agents must use the Interaction
// form exclusively.
//
// The comment safety-net BR (phase2-business-rules.now.ts) acts as a secondary
// enforcement layer for paths that bypass the form ACL (REST API with elevated
// token, etc.).

export const aclBlockCommentWrite = Acl({
    $id: 'x_24109_customerti_block_comment_write',
    type: 'record',
    table: 'task',
    field: 'comments',
    operation: 'write',
    active: true,
    script: `
// Admins always pass — break-glass override.
if (gs.hasRoleExact('admin')) {
    answer = true;
    return;
}

// Deny comment writes for all other users.
// Agents must use the Interaction form (New Interaction UI Action).
answer = false;
`,
});
