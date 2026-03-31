import '@servicenow/sdk/global';
import { Table, ChoiceColumn, HtmlColumn, ReferenceColumn } from '@servicenow/sdk/core';

// Extends the OOTB interaction table with five custom fields required for
// the collaborative communication layer. Fields use the u_ prefix per convention
// for additions to OOTB tables.

export const interactionExtension = Table({
    name: 'interaction',
    extends: 'interaction',
    label: 'Interaction',
    schema: {
        u_direction: ChoiceColumn({
            label: 'Direction',
            mandatory: true,
            default: 'outgoing',
            choices: {
                incoming: { label: 'Incoming', sequence: 0 },
                outgoing: { label: 'Outgoing', sequence: 1 },
            },
        }),
        u_type: ChoiceColumn({
            label: 'Type',
            mandatory: false,
            default: 'information',
            choices: {
                information:    { label: 'Informational',  sequence: 0 },
                call_to_action: { label: 'Action Required', sequence: 1 },
            },
            // u_type is only meaningful for outgoing interactions
        }),
        u_customer_scope: ChoiceColumn({
            label: 'Customer Scope',
            mandatory: true,
            default: 'general',
            choices: {
                general:  { label: 'General (broadcast)', sequence: 0 },
                specific: { label: 'Specific cases',      sequence: 1 },
            },
        }),
        u_body: HtmlColumn({
            label: 'Body',
            mandatory: false,
        }),
        u_parent_interaction: ReferenceColumn({
            label: 'Parent Interaction',
            mandatory: false,
            referenceTable: 'interaction',
            // Self-reference for reply threading; portal uses this for quote preview
        }),
    },
});
