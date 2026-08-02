# Family Second Brain and Ask HuddleUp

## Indexed sources

- events and appointment details
- tasks
- lists and list items
- Family Board posts
- album/photo captions
- Knowledge Cards

Do not index secrets, invitation tokens, billing data, signed URLs, or excluded
sensitive content.

## Ingestion

1. Build canonical text.
2. attach Circle and visibility metadata.
3. chunk only when needed.
4. compute content hash.
5. skip unchanged content.
6. generate full-text vector and embedding.
7. store model/version.
8. delete stale chunks.

## Query pipeline

1. Authenticate.
2. validate Circle and query.
3. verify active membership.
4. resolve authorized visibility.
5. create query embedding.
6. run Circle- and permission-filtered keyword/vector retrieval.
7. merge/rerank bounded results.
8. fetch authoritative source records.
9. build minimal context.
10. generate structured answer.
11. validate output.
12. return answer, evidence state, and source links.
13. record safe usage metadata.

Unauthorized text must never enter candidates, reranking, or model context.
