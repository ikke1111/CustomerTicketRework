import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    bom_json: {
                        table: 'sys_module'
                        id: 'fc496be0173a44f98e8d45fb18532656'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: 'cf5f3148f1054e4a8601d5d9fc633240'
                    }
                    src_server_AttachmentInterceptUtil_js: {
                        table: 'sys_module'
                        id: '2cffa29f44534d41ac0bce924313bb52'
                    }
                    src_server_CommentInterceptUtil_js: {
                        table: 'sys_module'
                        id: '5f0fe2ef258d4896a9769a8fc43bf3ef'
                    }
                    src_server_InteractionAjaxUtil_js: {
                        table: 'sys_module'
                        id: '408a4a8b925f419089d8a2dc74db88f5'
                    }
                    src_server_InteractionPortalUtil_js: {
                        table: 'sys_module'
                        id: '89e297f66e5140fc8e94c2e9335c33cc'
                    }
                    x_24109_customerti_action_required_auto_clear: {
                        table: 'sys_script'
                        id: '7eef3b1950e3442ab21c2bfac7eede4e'
                    }
                    x_24109_customerti_attachment_intercept: {
                        table: 'sys_script'
                        id: '931f37c89cb84e20a374414f3aee37ac'
                    }
                    x_24109_customerti_block_comment_create: {
                        table: 'sys_security_acl'
                        id: '5ca8faa47d0a47eb966b262f31f243a4'
                        deleted: true
                    }
                    x_24109_customerti_block_comment_write: {
                        table: 'sys_security_acl'
                        id: 'f4c33b0bb55740e7b5f1495633b32e9c'
                    }
                    x_24109_customerti_clear_action_required: {
                        table: 'sys_ui_action'
                        id: '7089c5b46a3846aeaeff8f36262cfe62'
                    }
                    x_24109_customerti_collab_ticket_page: {
                        table: 'sp_widget'
                        id: 'ca8b51dc732c49ed8cb6d98c2d69a02d'
                    }
                    x_24109_customerti_comment_safety_net: {
                        table: 'sys_script'
                        id: 'ef66dc4c8df045d4a0941841f0e52880'
                    }
                    x_24109_customerti_direction_type_sync: {
                        table: 'sys_script_client'
                        id: '50e2131de00d461497e1de2aa92b7cb9'
                    }
                    x_24109_customerti_mark_action_required: {
                        table: 'sys_ui_action'
                        id: '451a72272aa24e17968c587563aed252'
                    }
                    x_24109_customerti_mobile_redirect: {
                        table: 'sys_properties'
                        id: '054193b574dc46f8981a6fcf97653877'
                    }
                    x_24109_customerti_new_interaction: {
                        table: 'sys_ui_action'
                        id: 'b7d0aa38f99343d18406263463058704'
                    }
                    x_24109_customerti_pre_populate: {
                        table: 'sys_script_client'
                        id: '3915997276f3495b98eb6fa20e42197d'
                    }
                    x_24109_customerti_scope_visibility: {
                        table: 'sys_script_client'
                        id: 'e7b56851a79a42c7842e82d959246e81'
                    }
                    x_24109_customerti_share_attachment: {
                        table: 'sys_ui_action'
                        id: 'e3c86b3cc230460d9278e3eea8b9178b'
                    }
                }
                composite: [
                    {
                        table: 'sys_choice_set'
                        id: '01f6e3268df04a43baf1a6b10415df28'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                            element: 'u_link_type'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: '1fb2ea01220a47feba9c7fed6485fd0a'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                            element: 'u_link_type'
                            value: 'direct'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '2527e8468561427f880ceb663e36b73c'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                            element: 'NULL'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '2fa7d7452a5f45baa3bd2c96260f275e'
                        key: {
                            name: 'x_24109_customerti_interaction_case_scope'
                            element: 'u_case'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_db_object'
                        id: '390b64330b864fb8a5403c1cd23b6d81'
                        key: {
                            name: 'x_24109_customerti_interaction_case_scope'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '3f4c12fdd3c14b39997c6a3cb6d6bdb2'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                            element: 'u_interaction'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '46efd45357464a648b51c683d9e320f7'
                        key: {
                            name: 'x_24109_customerti_interaction_case_scope'
                            element: 'u_interaction'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '5c12c3df5d754fd289a54aea0fa56623'
                        key: {
                            name: 'x_24109_customerti_interaction_case_scope'
                            element: 'NULL'
                        }
                    },
                    {
                        table: 'ua_table_licensing_config'
                        id: '71f5f8c2b02e46e88f2fd96c7c931c90'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                        }
                    },
                    {
                        table: 'sys_choice'
                        id: '7abcaa9ba13b4f84bc0c6d4e8401d1d8'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                            element: 'u_link_type'
                            value: 'chain_inherited'
                        }
                    },
                    {
                        table: 'sys_db_object'
                        id: '7fa86956c5484adb80c29bf89763badf'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '8fa884b987794fb6a40268343a8d7954'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                            element: 'NULL'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: '9b49271855e54c59ad73a9e7a999b412'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                            element: 'u_interaction'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: '9fd12820d5d34bf4832afdc7e708fe4b'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                            element: 'u_ticket'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'a0ad8a87db924df3868f7396beed3f65'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                            element: 'u_link_type'
                            language: 'en'
                        }
                    },
                    {
                        table: 'ua_table_licensing_config'
                        id: 'c9dd97b22dd74627b69543df5aa19ca3'
                        key: {
                            name: 'x_24109_customerti_interaction_case_scope'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'cdde039825454b42b1f49e82757e0da5'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                            element: 'u_ticket'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'd99b9234de61452cbf5edae38fbd694d'
                        key: {
                            name: 'x_24109_customerti_interaction_ticket_rel'
                            element: 'u_link_type'
                        }
                    },
                    {
                        table: 'sys_documentation'
                        id: 'dba875e52c2a4d569ef9d2652dd4c49d'
                        key: {
                            name: 'x_24109_customerti_interaction_case_scope'
                            element: 'NULL'
                            language: 'en'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'e57de7c849514aacafbe8d01d09fc1c5'
                        key: {
                            name: 'x_24109_customerti_interaction_case_scope'
                            element: 'u_interaction'
                        }
                    },
                    {
                        table: 'sys_dictionary'
                        id: 'f5547121644145a185f89f1400e89c25'
                        key: {
                            name: 'x_24109_customerti_interaction_case_scope'
                            element: 'u_case'
                        }
                    },
                ]
            }
        }
    }
}
