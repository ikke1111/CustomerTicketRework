import '@servicenow/sdk/global';
import { Table, ReferenceColumn, ChoiceColumn } from '@servicenow/sdk/core';

// M2M table tracking all ticket relationships per interaction.
// u_ticket is polymorphic — it references task (the base table) which covers
// Case, Incident, Incident Task, SC Request, SC Request Item, SC Task,
// Change Request, Change Task, and Work Order.
//
// Link type semantics:
//   direct          — set explicitly when the interaction is authored; survives de-link
//   chain_inherited — populated by chain-walk query at read time; dropped on de-link

// Export name must match table name (SDK constraint).
// eslint-disable-next-line @typescript-eslint/naming-convention
export const x_24109_customerti_interaction_ticket_rel = Table({
    name: 'x_24109_customerti_interaction_ticket_rel',
    label: 'Interaction Ticket Relationship',
    extensible: false,
    accessibleFrom: 'package_private',
    schema: {
        u_interaction: ReferenceColumn({
            label: 'Interaction',
            mandatory: true,
            referenceTable: 'interaction',
        }),
        u_ticket: ReferenceColumn({
            label: 'Ticket',
            mandatory: true,
            referenceTable: 'task',
        }),
        u_link_type: ChoiceColumn({
            label: 'Link Type',
            mandatory: true,
            default: 'direct',
            choices: {
                direct:          { label: 'Direct',          sequence: 0 },
                chain_inherited: { label: 'Chain Inherited',  sequence: 1 },
            },
        }),
    },
});
