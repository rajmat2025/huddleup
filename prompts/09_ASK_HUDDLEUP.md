# Phase 09 — Ask HuddleUp RAG

## Read

- `docs/15_SECOND_BRAIN_RAG.md`
- `docs/07_SECURITY_RLS.md`
- `.cursor/rules/06-ai-rag.mdc`

## Objective

Implement permission-filtered hybrid retrieval and source-backed answers.

## Implement

- provider-neutral contracts
- source adapters
- content hashing
- chunking
- full-text vectors
- embeddings and versions
- index/update/delete workflow
- permission-constrained retrieval
- bounded merge/rerank
- `ask-huddleup` Edge Function
- structured output
- source deep links
- usage/quota accounting
- Ask HuddleUp mobile UI

## Required test data

- two Circles
- different roles
- adult-only data
- selected-member data
- removed member
- semantically similar unauthorized records

## Required AI tests

- insufficient evidence
- conflicting sources
- stale/deleted source
- provider timeout
- malformed output
- quota exceeded
- prompt injection inside a card
- proof that unauthorized chunks never enter model context
