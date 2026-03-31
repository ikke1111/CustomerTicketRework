import '@servicenow/sdk/global';
import { Property } from '@servicenow/sdk/core';

// Disable ServiceNow's automatic mobile redirect.
// Rationale: the portal macroponent (Phase 4) is built for the full-browser
// experience; the mobile app is out of scope for Phase 1–4 (see CLAUDE.md).

export const propMobileRedirect = Property({
    $id: 'x_24109_customerti_mobile_redirect',
    name: 'glide.servlet.mobile_redirect',
    value: 'false',
    type: 'boolean',
    description: 'Managed by x_24109_customerti — mobile app is out of scope; disable redirect to preserve workspace UX.',
});
