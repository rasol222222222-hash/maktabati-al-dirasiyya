# Textbook source files

The quiz and assistant can read chapter text from JSON files. The sample for
third intermediate mathematics, chapter 2, is:

`books/intermediate-3/math/chapter-2.json`

Replace the empty `chapterTitle`, textbook metadata, and `pages` entries with
the actual textbook details and transcribed text. Keep the context fields
(`stage`, `grade`, `branch`, `subject`, and `chapterNumber`) unchanged so the
app can verify which book the text belongs to. Use `"branch": "مشترك"` for
middle-school grades. Each page entry has a `number` (or `null` if unknown)
and a `text` string; include the actual page text only. Questions are generated
from this text, not entered separately. The app reports that no test is
available while the page text is empty.

The catalog entry for this exact stage, grade, and subject points to the JSON
file. Other entries without a `textbookSourcePath` show a missing-book-text
notice; internal reference files are never used as textbook quiz sources.
