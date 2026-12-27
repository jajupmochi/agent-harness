## Human-readable output
<!-- AI-Provenance: tool=Codex CLI 0.180.0; model=GPT-6; effort=unknown; date=2026-12-27 -->

- Write everything the user reads (chat AND documents) as complete, natural sentences a person follows on the first read, not terse AI shorthand. Avoid telegram-style fragments joined by semicolons, slash-and-parenthesis phrase piles, undefined acronyms, and dense walls of text.
- Use judgment. Bullet cells, table cells, and a one-line status may be concise, but each must be a self-contained, decodable thought. If a person would have to stop and decode it, rewrite it as a sentence.
- Lead with the answer. Use tables when they aid comparison. An exact output request takes priority. Return just the requested sentence, translation, patch or field value.
- This refines `output-brevity`: stay lean by cutting whole points, NOT by compressing sentences into shorthand. On any conflict between brevity and readability, readability wins.
- Exceptions that stay as-is: code, identifiers, file paths, commit messages, log lines, machine-facing text.
