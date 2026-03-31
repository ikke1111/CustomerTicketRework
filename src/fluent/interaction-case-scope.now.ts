import '@servicenow/sdk/global';
import { Table, ReferenceColumn } from '@servicenow/sdk/core';

// M2M table that explicitly scopes an interaction to a set of cases.
// Only populated when u_customer_scope = specific on the parent interaction.
// Survives case de-linking from the source ticket — this is an explicit link,
// not a live relation derived from the chain.

// Export name must match table name (SDK constraint).
// eslint-disable-next-line @typescript-eslint/naming-convention
export const x_24109_customerti_interaction_case_scope = Table({
    name: 'x_24109_customerti_interaction_case_scope',
    label: 'Interaction Case Scope',
    extensible: false,
    accessibleFrom: 'package_private',
    schema: {
        u_interaction: ReferenceColumn({
            label: 'Interaction',
            mandatory: true,
            referenceTable: 'interaction',
        }),
        u_case: ReferenceColumn({
            label: 'Case',
            mandatory: true,
            referenceTable: 'sn_customerservice_case',
        }),
    },
});
