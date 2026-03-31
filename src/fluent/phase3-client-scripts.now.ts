import '@servicenow/sdk/global';
import { ClientScript } from '@servicenow/sdk/core';

// ─────────────────────────────────────────────────────────────────────────────
// CS 1 — Direction → Type sync
// Table: interaction | Type: onChange | Field: u_direction
// ─────────────────────────────────────────────────────────────────────────────
export const csDirectionTypeSync = ClientScript({
    $id: 'x_24109_customerti_direction_type_sync',
    name: 'x_24109_customerti_direction_type_sync',
    table: 'interaction',
    type: 'onChange',
    field: 'u_direction',
    active: true,
    script: `
function onChange(control, oldValue, newValue, isLoading) {
    if (isLoading) {
        return;
    }

    if (newValue === 'incoming') {
        g_form.setValue('u_type', '');
        g_form.setReadOnly('u_type', true);
        g_form.setDisplay('u_type', false);
    } else {
        g_form.setReadOnly('u_type', false);
        g_form.setDisplay('u_type', true);

        if (!g_form.getValue('u_type')) {
            g_form.setValue('u_type', 'information');
        }
    }
}
`,
});

// ─────────────────────────────────────────────────────────────────────────────
// CS 2 — Scope → Linked Cases section visibility
// Table: interaction | Type: onChange | Field: u_customer_scope
// ─────────────────────────────────────────────────────────────────────────────
export const csScopeVisibility = ClientScript({
    $id: 'x_24109_customerti_scope_visibility',
    name: 'x_24109_customerti_scope_visibility',
    table: 'interaction',
    type: 'onChange',
    field: 'u_customer_scope',
    active: true,
    script: `
function onChange(control, oldValue, newValue, isLoading) {
    const boolSpecific = newValue === 'specific';

    g_form.setSectionDisplay('Linked Cases', boolSpecific);

    if (boolSpecific && !isLoading) {
        g_form.addInfoMessage(
            'Select the cases that should see this interaction using the Linked Cases section below.'
        );
    }
}
`,
});

// ─────────────────────────────────────────────────────────────────────────────
// CS 3 — Form pre-population on new record
// Table: interaction | Type: onLoad
// ─────────────────────────────────────────────────────────────────────────────
export const csPrePopulate = ClientScript({
    $id: 'x_24109_customerti_pre_populate',
    name: 'x_24109_customerti_pre_populate',
    table: 'interaction',
    type: 'onLoad',
    active: true,
    script: `
function onLoad() {
    const strDirection = g_form.getValue('u_direction') || 'outgoing';
    const strScope     = g_form.getValue('u_customer_scope') || 'general';

    if (strDirection === 'incoming') {
        g_form.setReadOnly('u_type', true);
        g_form.setDisplay('u_type', false);
    } else {
        g_form.setReadOnly('u_type', false);
        g_form.setDisplay('u_type', true);
    }

    g_form.setSectionDisplay('Linked Cases', strScope === 'specific');
}
`,
});
