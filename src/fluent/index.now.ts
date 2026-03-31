import '@servicenow/sdk/global';

// ── Phase 1: Data model ───────────────────────────────────────────────────────
// NOTE: interaction-extension.now.ts defines u_ fields for the OOTB interaction
// table. The SDK Table() factory cannot extend OOTB tables (name must carry the
// scope prefix). Those five fields (u_direction, u_type, u_customer_scope,
// u_body, u_parent_interaction) must be created manually on the instance via
// Studio or the Dictionary — they are documented in interaction-extension.now.ts.
export { x_24109_customerti_interaction_case_scope } from './interaction-case-scope.now';
export { x_24109_customerti_interaction_ticket_rel } from './interaction-ticket-rel.now';

// ── Phase 2: Business Rules, ACLs, System Properties ─────────────────────────
export { aclBlockCommentWrite } from './phase2-acls.now';
export {
    brCommentSafetyNet,
    brAttachmentIntercept,
    brActionRequiredAutoClear,
} from './phase2-business-rules.now';
export { propMobileRedirect } from './phase2-system-properties.now';

// ── Phase 3: Workspace interaction form ───────────────────────────────────────
// NOTE: Form view layout must be configured manually in Studio — SDK has no Form
// factory in this version. See phase3-form-config.now.ts for documentation.
export {
    csDirectionTypeSync,
    csScopeVisibility,
    csPrePopulate,
} from './phase3-client-scripts.now';
export {
    uiActionNewInteraction,
    uiActionShareAttachment,
    uiActionMarkActionRequired,
    uiActionClearActionRequired,
} from './phase3-ui-actions.now';

// ── Phase 4: Customer portal ──────────────────────────────────────────────────
// SPWidget deployed via SDK. Macroponents must be created manually in UI Builder
// (see phase4-macroponents.now.ts for template/script/css source content).
export { portalWidget } from './phase4-portal-widget.now';
