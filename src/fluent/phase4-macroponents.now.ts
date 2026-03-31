import '@servicenow/sdk/global';

// ─────────────────────────────────────────────────────────────────────────────
// Phase 4 — UI Builder macroponent definitions
//
// NOTE: The now-sdk does not provide a first-class factory for sys_ux_macroponent.
// These objects are exported as design-spec references only. They are NOT
// automatically deployed by now-sdk build/install. Each macroponent must be
// created manually in UI Builder on the target instance, using the template,
// client_script, and css values below as source content.
//
// Component tree:
//   x_24109_customerti_ticket_workspace   (root — receives caseSysId prop)
//   ├── x_24109_customerti_activity_feed  (interaction bubbles + broadcast strip)
//   ├── x_24109_customerti_interaction_composer  (dual-mode composer)
//   └── x_24109_customerti_attachment_strip      (right panel: customer attachments)
//
// All data fetches go via InteractionPortalUtil (GlideAjax / REST).
// State management follows the Now Experience action-handler pattern.
// Template syntax: Now Experience Zurich declarative HTML with [[ ]] interpolation.
// ─────────────────────────────────────────────────────────────────────────────

export const macroponentTicketWorkspace = {
    name: 'x_24109_customerti_ticket_workspace',
    label: 'Ticket Workspace',
    category: 'custom',
    description: 'Root portal workspace: top bar, interaction feed, composer, right panel.',

    properties: [
        { name: 'caseSysId', type: 'string', label: 'Case Sys ID', required: true },
    ],

    template: `
<div class="workspace-root">

  <!-- Top bar -->
  <div class="top-bar">
    <div class="ticket-header">
      <span class="ticket-number">[[state.ticket.number]]</span>
      <span class="ticket-title">[[state.ticket.short_description]]</span>
      <span class="state-pill state-[[state.ticket.state]]">
        [[state.ticket.state_label]]
      </span>
    </div>

    <div class="ticket-description" @render="[[!!state.ticket.description]]">
      <div class="description-body [[state.descExpanded ? '' : 'truncated']]">
        [[state.ticket.description]]
      </div>
      <button class="btn-link" @on:click="[[dispatch('TOGGLE_DESC')]]">
        [[state.descExpanded ? 'Show less' : 'Show more']]
      </button>
    </div>
  </div>

  <!-- Error banner -->
  <div class="error-banner" @render="[[!!state.error]]">
    [[state.error]]
  </div>

  <!-- Main layout -->
  <div class="workspace-layout" @render="[[!state.loading]]">

    <!-- Centre panel -->
    <div class="centre-panel">

      <!-- Filter bar -->
      <div class="filter-bar">
        <button
          @each="chip in state.filterChips"
          class="chip [[chip.value === state.filter ? 'active' : '']]"
          @on:click="[[dispatch('SET_FILTER', {filter: chip.value})]]">
          [[chip.label]]
        </button>
        <input
          class="search-input"
          type="text"
          placeholder="Search..."
          value="[[state.searchQuery]]"
          @on:input="[[dispatch('SET_SEARCH', {query: event.target.value})]]" />
      </div>

      <!-- Broadcast strip -->
      <div class="broadcast-strip" @render="[[state.broadcastItems.length > 0]]">
        <span class="broadcast-label">
          [[state.broadcastItems.length]] broadcast notice[[state.broadcastItems.length > 1 ? 's' : '']]
        </span>
      </div>

      <!-- Activity feed sub-component -->
      <x-24109-customerti-activity-feed
        interactions="[[state.visibleInteractions]]"
        on-now-reply-clicked="[[dispatch('SET_REPLY_TARGET', event.detail)]]">
      </x-24109-customerti-activity-feed>

      <!-- Composer sub-component -->
      <x-24109-customerti-interaction-composer
        case-sys-id="[[properties.caseSysId]]"
        parent-interaction="[[state.replyTarget]]"
        mode="[[state.composerMode]]"
        on-now-interaction-sent="[[dispatch('INTERACTION_SENT', event.detail)]]"
        on-now-mode-changed="[[dispatch('SET_COMPOSER_MODE', event.detail)]]"
        on-now-reply-cancelled="[[dispatch('CLEAR_REPLY_TARGET')]]">
      </x-24109-customerti-interaction-composer>

    </div>

    <!-- Right panel -->
    <div class="right-panel">

      <!-- Knowledge articles -->
      <div class="panel-section" @render="[[state.knowledgeLinks.length > 0]]">
        <h3 class="panel-section-title">Knowledge Articles</h3>
        <ul class="kb-list">
          <li @each="link in state.knowledgeLinks">
            <a href="[[link.url]]" target="_blank" class="kb-link">
              [[link.short_description]]
            </a>
          </li>
        </ul>
      </div>

      <!-- Related incident — visible to customers per design decision -->
      <div class="panel-section" @render="[[!!state.relatedTicket.sys_id]]">
        <h3 class="panel-section-title">Related Ticket</h3>
        <div class="related-ticket-card">
          <span class="ticket-number">[[state.relatedTicket.number]]</span>
          <span class="ticket-desc">[[state.relatedTicket.short_description]]</span>
          <span class="state-pill">[[state.relatedTicket.state_label]]</span>
        </div>
      </div>

      <!-- Attachment strip sub-component -->
      <x-24109-customerti-attachment-strip
        case-sys-id="[[properties.caseSysId]]"
        attachments="[[state.attachments]]">
      </x-24109-customerti-attachment-strip>

    </div>
  </div>

  <!-- Loading state -->
  <div class="loading-spinner" @render="[[state.loading]]">
    Loading...
  </div>

</div>
    `.trim(),

    client_script: `
({
    initialState: {
        loading: true,
        error: '',
        ticket: {},
        interactions: [],
        visibleInteractions: [],
        broadcastItems: [],
        relatedTicket: {},
        knowledgeLinks: [],
        attachments: [],
        filter: 'all',
        searchQuery: '',
        filterChips: [
            { value: 'all',            label: 'All' },
            { value: 'information',    label: 'Informational' },
            { value: 'call_to_action', label: 'Action Required' },
        ],
        descExpanded: false,
        replyTarget: null,
        composerMode: 'new',
    },

    onInit({ state, dispatch, properties }) {
        const strCaseSysId = properties.caseSysId;
        if (!strCaseSysId) {
            dispatch('SET_ERROR', { error: 'No case sys_id provided.' });
            return;
        }

        Promise.all([
            this._fetch('getTicketInfo',            strCaseSysId),
            this._fetch('getInteractionsForPortal', strCaseSysId),
            this._fetch('getRelatedIncident',       strCaseSysId),
            this._fetch('getKnowledgeLinks',        strCaseSysId),
            this._fetch('getCustomerAttachments',   strCaseSysId),
        ]).then(([ticket, interactions, relatedTicket, knowledgeLinks, attachments]) => {
            dispatch('DATA_LOADED', { ticket, interactions, relatedTicket, knowledgeLinks, attachments });
        }).catch(() => {
            dispatch('SET_ERROR', { error: 'Failed to load case data.' });
        });
    },

    actionHandlers: {
        DATA_LOADED({ action, state }) {
            const { ticket, interactions, relatedTicket, knowledgeLinks, attachments } = action.payload;
            return {
                ...state,
                loading: false,
                ticket,
                interactions,
                visibleInteractions: this._applyFilters(interactions, state.filter, state.searchQuery),
                broadcastItems: interactions.filter(i => i.scope === 'general'),
                relatedTicket,
                knowledgeLinks,
                attachments,
            };
        },
        SET_FILTER({ action, state }) {
            const { filter } = action.payload;
            return { ...state, filter, visibleInteractions: this._applyFilters(state.interactions, filter, state.searchQuery) };
        },
        SET_SEARCH({ action, state }) {
            const { query } = action.payload;
            return { ...state, searchQuery: query, visibleInteractions: this._applyFilters(state.interactions, state.filter, query) };
        },
        TOGGLE_DESC({ state }) {
            return { ...state, descExpanded: !state.descExpanded };
        },
        SET_REPLY_TARGET({ action, state }) {
            return { ...state, replyTarget: action.payload, composerMode: 'reply' };
        },
        CLEAR_REPLY_TARGET({ state }) {
            return { ...state, replyTarget: null, composerMode: 'new' };
        },
        SET_COMPOSER_MODE({ action, state }) {
            return { ...state, composerMode: action.payload.mode, replyTarget: action.payload.mode === 'new' ? null : state.replyTarget };
        },
        INTERACTION_SENT({ action, state, dispatch, properties }) {
            dispatch('CLEAR_REPLY_TARGET');
            this._fetch('getInteractionsForPortal', properties.caseSysId).then(interactions => {
                dispatch('REFRESH_INTERACTIONS', { interactions });
            });
            return state;
        },
        REFRESH_INTERACTIONS({ action, state }) {
            const { interactions } = action.payload;
            return { ...state, interactions, visibleInteractions: this._applyFilters(interactions, state.filter, state.searchQuery), broadcastItems: interactions.filter(i => i.scope === 'general') };
        },
        SET_ERROR({ action, state }) {
            return { ...state, loading: false, error: action.payload.error };
        },
    },

    _applyFilters(arrInteractions, strFilter, strQuery) {
        let arr = arrInteractions;
        if (strFilter !== 'all') { arr = arr.filter(i => i.type === strFilter); }
        if (strQuery && strQuery.trim()) {
            const strLower = strQuery.toLowerCase();
            arr = arr.filter(i => i.body_preview.toLowerCase().includes(strLower) || i.created_by.toLowerCase().includes(strLower));
        }
        return arr;
    },

    _fetch(strMethodName, strCaseSysId) {
        return new Promise((resolve, reject) => {
            const ga = new GlideAjax('InteractionPortalUtil');
            ga.addParam('sysparm_name',        strMethodName);
            ga.addParam('sysparm_case_sys_id', strCaseSysId);
            ga.getXMLAnswer(strAnswer => {
                if (!strAnswer || strAnswer.indexOf('ERROR') === 0) { reject(new Error(strAnswer || 'Empty response')); return; }
                try { resolve(JSON.parse(strAnswer)); } catch (e) { reject(e); }
            });
        });
    },
})
    `.trim(),

    css: `
.workspace-root { display: flex; flex-direction: column; gap: var(--now-global-space-8); }
.top-bar { padding: var(--now-global-space-6); background: var(--now-color-background-primary); border-bottom: 1px solid var(--now-color-border-decorative); }
.ticket-header { display: flex; align-items: center; gap: var(--now-global-space-4); }
.ticket-number { font-weight: var(--now-global-font-weight-bold); color: var(--now-color-text-secondary); }
.ticket-title { flex: 1; font-size: var(--now-global-font-size-heading-sm); }
.state-pill { padding: 2px 8px; border-radius: 12px; font-size: var(--now-global-font-size-sm); background: var(--now-color-background-decorative-secondary); }
.description-body.truncated { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.btn-link { background: none; border: none; color: var(--now-color-text-brand); cursor: pointer; padding: 0; }
.workspace-layout { display: grid; grid-template-columns: 1fr 320px; gap: var(--now-global-space-6); padding: var(--now-global-space-6); }
.centre-panel { display: flex; flex-direction: column; gap: var(--now-global-space-4); min-width: 0; }
.filter-bar { display: flex; align-items: center; gap: var(--now-global-space-3); flex-wrap: wrap; }
.chip { padding: 4px 12px; border-radius: 16px; border: 1px solid var(--now-color-border-decorative); background: var(--now-color-background-primary); cursor: pointer; }
.chip.active { background: var(--now-color-background-brand-primary); color: var(--now-color-text-on-interactive); border-color: var(--now-color-background-brand-primary); }
.search-input { margin-left: auto; padding: 4px 10px; border: 1px solid var(--now-color-border-primary); border-radius: 4px; }
.broadcast-strip { display: flex; align-items: center; gap: var(--now-global-space-2); padding: var(--now-global-space-2) var(--now-global-space-4); background: var(--now-color-background-info-subtle); border-radius: 4px; }
.right-panel { display: flex; flex-direction: column; gap: var(--now-global-space-4); }
.panel-section { background: var(--now-color-background-primary); border: 1px solid var(--now-color-border-decorative); border-radius: 8px; padding: var(--now-global-space-4); }
.panel-section-title { margin: 0 0 var(--now-global-space-3); font-size: var(--now-global-font-size-sm); font-weight: var(--now-global-font-weight-bold); color: var(--now-color-text-secondary); text-transform: uppercase; }
.kb-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--now-global-space-2); }
.kb-link { color: var(--now-color-text-brand); text-decoration: none; font-size: var(--now-global-font-size-sm); }
.related-ticket-card { display: flex; flex-direction: column; gap: var(--now-global-space-1); }
.error-banner { padding: var(--now-global-space-4); background: var(--now-color-background-danger-subtle); color: var(--now-color-text-danger); border-radius: 4px; margin: var(--now-global-space-4); }
.loading-spinner { padding: var(--now-global-space-8); text-align: center; color: var(--now-color-text-secondary); }
    `.trim(),
};

export const macroponentActivityFeed = {
    name: 'x_24109_customerti_activity_feed',
    label: 'Interaction Activity Feed',
    category: 'custom',

    template: `
<div class="activity-feed">
  <div class="empty-state" @render="[[properties.interactions.length === 0]]">No interactions yet.</div>
  <div @each="interaction in properties.interactions" class="bubble-row [[interaction.direction === 'incoming' ? 'incoming' : 'outgoing']]">
    <div class="quote-preview" @render="[[!!interaction.parent_sys_id]]">
      <span class="quote-bar"></span>
      <span class="quote-text">[[interaction.parent_preview]]</span>
    </div>
    <div class="bubble [[interaction.direction === 'incoming' ? 'bubble-incoming' : 'bubble-outgoing']]">
      <div class="bubble-tags">
        <span class="tag tag-direction tag-[[interaction.direction]]">[[interaction.direction === 'incoming' ? 'Customer' : 'Agent']]</span>
        <span class="tag tag-type tag-[[interaction.type]]" @render="[[interaction.type === 'call_to_action']]">Action Required</span>
      </div>
      <div class="bubble-body" innerHTML="[[interaction.body]]"></div>
      <div class="bubble-footer">
        <span class="bubble-time">[[interaction.created_on]]</span>
        <button class="btn-reply" @on:click="[[dispatch('REPLY_CLICKED', {sys_id: interaction.sys_id, body_preview: interaction.body_preview})]]">&#x21A9; Reply</button>
      </div>
    </div>
  </div>
</div>
    `.trim(),

    client_script: `
({
    actionHandlers: {
        REPLY_CLICKED({ action, dispatch }) {
            dispatch('NOW_REPLY_CLICKED', action.payload);
        },
    },
})
    `.trim(),

    css: `
.activity-feed { display: flex; flex-direction: column; gap: var(--now-global-space-4); overflow-y: auto; }
.empty-state { text-align: center; color: var(--now-color-text-tertiary); padding: var(--now-global-space-8); }
.bubble-row { display: flex; flex-direction: column; max-width: 75%; }
.bubble-row.incoming { align-self: flex-start; }
.bubble-row.outgoing { align-self: flex-end; align-items: flex-end; }
.quote-preview { display: flex; gap: var(--now-global-space-2); padding: var(--now-global-space-2) var(--now-global-space-3); background: var(--now-color-background-decorative-secondary); border-radius: 4px; margin-bottom: var(--now-global-space-1); }
.quote-bar { width: 3px; background: var(--now-color-background-brand-primary); border-radius: 2px; flex-shrink: 0; }
.quote-text { font-size: var(--now-global-font-size-sm); color: var(--now-color-text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 300px; }
.bubble { padding: var(--now-global-space-3) var(--now-global-space-4); border-radius: 12px; }
.bubble-incoming { background: var(--now-color-background-primary); border: 1px solid var(--now-color-border-decorative); border-bottom-left-radius: 2px; }
.bubble-outgoing { background: var(--now-color-background-brand-primary); color: var(--now-color-text-on-interactive); border-bottom-right-radius: 2px; }
.bubble-tags { display: flex; gap: var(--now-global-space-2); margin-bottom: var(--now-global-space-2); }
.tag { padding: 1px 6px; border-radius: 10px; font-size: 11px; font-weight: var(--now-global-font-weight-bold); }
.tag-incoming { background: rgba(0,0,0,0.08); }
.tag-outgoing { background: rgba(255,255,255,0.2); }
.tag-call_to_action { background: var(--now-color-background-warning-subtle); color: var(--now-color-text-warning); }
.bubble-body { font-size: var(--now-global-font-size-md); line-height: 1.5; word-break: break-word; }
.bubble-footer { display: flex; align-items: center; justify-content: space-between; margin-top: var(--now-global-space-2); }
.bubble-time { font-size: var(--now-global-font-size-xs); opacity: 0.7; }
.btn-reply { background: none; border: none; cursor: pointer; font-size: var(--now-global-font-size-sm); opacity: 0.8; padding: 0; }
    `.trim(),
};

export const macroponentInteractionComposer = {
    name: 'x_24109_customerti_interaction_composer',
    label: 'Interaction Composer',
    category: 'custom',

    template: `
<div class="composer">
  <div class="composer-tabs">
    <button class="composer-tab [[properties.mode === 'new' ? 'active' : '']]" @on:click="[[dispatch('SET_MODE', {mode: 'new'})]]">New message</button>
    <button class="composer-tab [[properties.mode === 'reply' ? 'active' : '']]" @render="[[!!properties.parentInteraction]]" @on:click="[[dispatch('SET_MODE', {mode: 'reply'})]]">Replying</button>
    <button class="btn-cancel-reply" @render="[[properties.mode === 'reply' && !!properties.parentInteraction]]" @on:click="[[dispatch('CANCEL_REPLY')]]" title="Discard reply context">&#x2715;</button>
  </div>
  <div class="reply-quote" @render="[[properties.mode === 'reply' && !!properties.parentInteraction]]">
    <span class="quote-bar"></span>
    <span class="quote-preview-text">[[properties.parentInteraction && properties.parentInteraction.body_preview]]</span>
  </div>
  <textarea class="composer-body" rows="4" placeholder="[[properties.mode === 'reply' ? 'Write your reply...' : 'Write a new message...']]" value="[[state.body]]" @on:input="[[dispatch('SET_BODY', {body: event.target.value})]]" disabled="[[state.submitting]]"></textarea>
  <div class="composer-footer">
    <div class="sending-to">
      <label class="sending-to-label">Sending to</label>
      <span class="sending-to-value">Your case</span>
    </div>
    <button class="btn-submit" @on:click="[[dispatch('SUBMIT')]]" disabled="[[state.submitting || !state.body.trim()]]">[[state.submitting ? 'Sending...' : 'Send']]</button>
  </div>
  <div class="composer-error" @render="[[!!state.error]]">[[state.error]]</div>
</div>
    `.trim(),

    client_script: `
({
    initialState: { body: '', submitting: false, error: '' },
    actionHandlers: {
        SET_BODY({ action, state }) { return { ...state, body: action.payload.body, error: '' }; },
        SET_MODE({ action, dispatch }) {
            dispatch('NOW_MODE_CHANGED', { mode: action.payload.mode });
            if (action.payload.mode === 'new') { dispatch('CANCEL_REPLY'); }
        },
        CANCEL_REPLY({ dispatch }) { dispatch('NOW_REPLY_CANCELLED'); },
        SUBMIT({ state, dispatch, properties }) {
            if (!state.body.trim()) { return { ...state, error: 'Please enter a message.' }; }
            const strMethod = properties.mode === 'reply' && properties.parentInteraction ? 'submitReply' : 'submitNewMessage';
            const ga = new GlideAjax('InteractionPortalUtil');
            ga.addParam('sysparm_name',        strMethod);
            ga.addParam('sysparm_case_sys_id', properties.caseSysId);
            ga.addParam('sysparm_body',        state.body);
            if (strMethod === 'submitReply' && properties.parentInteraction) {
                ga.addParam('sysparm_parent_sys_id', properties.parentInteraction.sys_id);
            }
            ga.getXMLAnswer(strAnswer => {
                if (!strAnswer || strAnswer.indexOf('ERROR') === 0) {
                    dispatch('SUBMIT_ERROR', { error: strAnswer || 'Failed to send message.' });
                } else {
                    dispatch('SUBMIT_SUCCESS', { sys_id: strAnswer });
                }
            });
            return { ...state, submitting: true, error: '' };
        },
        SUBMIT_SUCCESS({ action, state, dispatch }) {
            dispatch('NOW_INTERACTION_SENT', { sys_id: action.payload.sys_id });
            return { ...state, submitting: false, body: '', error: '' };
        },
        SUBMIT_ERROR({ action, state }) { return { ...state, submitting: false, error: action.payload.error }; },
    },
})
    `.trim(),

    css: `
.composer { border: 1px solid var(--now-color-border-primary); border-radius: 8px; overflow: hidden; background: var(--now-color-background-primary); }
.composer-tabs { display: flex; align-items: center; border-bottom: 1px solid var(--now-color-border-decorative); }
.composer-tab { padding: var(--now-global-space-3) var(--now-global-space-4); background: none; border: none; cursor: pointer; color: var(--now-color-text-secondary); border-bottom: 2px solid transparent; }
.composer-tab.active { color: var(--now-color-text-brand); border-bottom-color: var(--now-color-text-brand); }
.btn-cancel-reply { margin-left: auto; padding: var(--now-global-space-2) var(--now-global-space-3); background: none; border: none; cursor: pointer; color: var(--now-color-text-tertiary); }
.reply-quote { display: flex; gap: var(--now-global-space-2); padding: var(--now-global-space-2) var(--now-global-space-4); background: var(--now-color-background-decorative-secondary); }
.quote-bar { width: 3px; background: var(--now-color-background-brand-primary); border-radius: 2px; flex-shrink: 0; }
.quote-preview-text { font-size: var(--now-global-font-size-sm); color: var(--now-color-text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.composer-body { width: 100%; padding: var(--now-global-space-3) var(--now-global-space-4); border: none; resize: vertical; font-size: var(--now-global-font-size-md); font-family: inherit; line-height: 1.5; outline: none; box-sizing: border-box; }
.composer-footer { display: flex; align-items: center; justify-content: space-between; padding: var(--now-global-space-3) var(--now-global-space-4); border-top: 1px solid var(--now-color-border-decorative); }
.sending-to { display: flex; align-items: center; gap: var(--now-global-space-2); font-size: var(--now-global-font-size-sm); }
.sending-to-label { color: var(--now-color-text-secondary); }
.btn-submit { padding: var(--now-global-space-2) var(--now-global-space-5); background: var(--now-color-background-brand-primary); color: var(--now-color-text-on-interactive); border: none; border-radius: 4px; cursor: pointer; font-weight: var(--now-global-font-weight-bold); }
.btn-submit:disabled { opacity: 0.5; cursor: not-allowed; }
.composer-error { padding: var(--now-global-space-2) var(--now-global-space-4); background: var(--now-color-background-danger-subtle); color: var(--now-color-text-danger); font-size: var(--now-global-font-size-sm); }
    `.trim(),
};

export const macroponentAttachmentStrip = {
    name: 'x_24109_customerti_attachment_strip',
    label: 'Customer Attachment Strip',
    category: 'custom',

    template: `
<div class="attachment-strip panel-section">
  <h3 class="panel-section-title">Attachments</h3>
  <div class="attachment-empty" @render="[[properties.attachments.length === 0]]">No shared attachments.</div>
  <ul class="attachment-list" @render="[[properties.attachments.length > 0]]">
    <li @each="file in properties.attachments" class="attachment-item">
      <span class="attachment-icon">&#x1F4CE;</span>
      <div class="attachment-info">
        <a class="attachment-name" href="[['/sys_attachment.do?sys_id=' + file.sys_id]]" target="_blank" download="[[file.file_name]]">[[file.file_name]]</a>
        <span class="attachment-meta">[[state.formatBytes(file.size_bytes)]]</span>
      </div>
    </li>
  </ul>
</div>
    `.trim(),

    client_script: `
({
    initialState: {},
    formatBytes(intBytes) {
        if (intBytes < 1024)    { return intBytes + ' B'; }
        if (intBytes < 1048576) { return (intBytes / 1024).toFixed(1) + ' KB'; }
        return (intBytes / 1048576).toFixed(1) + ' MB';
    },
})
    `.trim(),

    css: `
.attachment-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--now-global-space-2); }
.attachment-item { display: flex; align-items: flex-start; gap: var(--now-global-space-2); padding: var(--now-global-space-2) 0; border-bottom: 1px solid var(--now-color-border-decorative); }
.attachment-item:last-child { border-bottom: none; }
.attachment-icon { flex-shrink: 0; }
.attachment-info { display: flex; flex-direction: column; min-width: 0; }
.attachment-name { color: var(--now-color-text-brand); text-decoration: none; font-size: var(--now-global-font-size-sm); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.attachment-name:hover { text-decoration: underline; }
.attachment-meta { font-size: var(--now-global-font-size-xs); color: var(--now-color-text-tertiary); }
.attachment-empty { font-size: var(--now-global-font-size-sm); color: var(--now-color-text-tertiary); }
    `.trim(),
};
