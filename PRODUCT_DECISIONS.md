# HuddleUp Product and Architecture Decisions

| ID    | Decision                                                                            | Status | Rationale                                                                          |
| ----- | ----------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------- |
| D-001 | Initial market is immediate and extended families only.                             | Locked | Avoids neighborhood moderation, verification, commerce, and weak-trust complexity. |
| D-002 | A user has one account and may join multiple independent Family Circles.            | Locked | Supports household, extended-family, and caregiving use cases.                     |
| D-003 | No nested Circles in MVP.                                                           | Locked | Reduces navigation and authorization complexity.                                   |
| D-004 | Main navigation: Today, Calendar, Lists, Memories, Ask HuddleUp.                    | Locked | Balances daily utility, emotional retention, and retrieval.                        |
| D-005 | Appointments are specialized events.                                                | Locked | Reuses scheduling infrastructure.                                                  |
| D-006 | Chores and general responsibilities use one task engine.                            | Locked | Avoids duplicate recurrence and assignment logic.                                  |
| D-007 | Grocery, shopping, packing, and checklists use one list engine.                     | Locked | Avoids duplicate synchronization logic.                                            |
| D-008 | Family Board provides contextual threads, not full messaging.                       | Locked | Avoids competing with WhatsApp/iMessage and reduces notification complexity.       |
| D-009 | Photos are organized around events, albums, people, and dates.                      | Locked | Produces a useful family archive rather than a generic feed.                       |
| D-010 | Knowledge Cards are the structured second-brain foundation.                         | Locked | Improves retrieval and provenance.                                                 |
| D-011 | Ask HuddleUp uses RAG with authorization before retrieval.                          | Locked | Prevents unauthorized text from reaching the LLM.                                  |
| D-012 | AI answers include source links and uncertainty state.                              | Locked | Makes answers verifiable.                                                          |
| D-013 | React Native + Expo is the mobile framework.                                        | Locked | Fast cross-platform delivery with native capabilities.                             |
| D-014 | Supabase/PostgreSQL is the MVP backend.                                             | Locked | Fits relational permissions, realtime, media, and vector search.                   |
| D-015 | Architecture is a modular monolith.                                                 | Locked | Reduces operational complexity before product-market fit.                          |
| D-016 | The product will not claim blanket E2EE for AI-searchable content.                  | Locked | Cloud AI processing and blanket E2EE are incompatible.                             |
| D-017 | No password manager, stored-value account, or payment processing.                   | Locked | Avoids high-risk security and financial scope.                                     |
| D-018 | Child/teen roles require restricted permissions and a pre-launch compliance review. | Locked | Family products involving minors need deliberate controls.                         |
| D-019 | Storage, AI, members, and notifications have explicit quotas.                       | Locked | Controls cost and abuse.                                                           |
| D-020 | Hardware is deferred; tablet dashboard mode may follow.                             | Locked | Avoids manufacturing and support burden.                                           |
