# Architecture decisions (locked)

Last updated: 12 December 2026. Change this file whenever a decision changes.

## 1. One engine, two lists
- A **knowledge base** is a list of universities plus facts about them. There are two kinds:
  - the **master list** (owned by the platform admin; used for independent students and, optionally, by consultancies);
  - one **consultancy list** per consultancy (built from its own Excel sheets, manual entry and counselor notes).
- Both lists follow exactly the same process.

## 2. What goes where
- **General details** (fees, scholarship summary, IELTS/PTE requirements, English waiver, MOI, minimum GPA/percentage, deadlines):
  from Excel, flyers, manual entry, or admin voice entry. Typically 15-20 universities per consultancy list.
  Excel always carries the minimum GPA, minimum IELTS/PTE, average scholarship and general fee.
- **Course details** (course page, fee page, scholarship page, course fee): NOT expected in Excel. Found on demand and then saved.
- **Flyers and brochures** (from universities and agents): one flyer = one university + one intake, with requirements, courses,
  fees and scholarships. Upload -> AI reads it into a DRAFT -> a list maintainer reviews -> saved with source type `flyer`.
  Nothing from a flyer enters the list without that human review.

## 3. Cache-first lookup (saves AI tokens)
For every fact a student needs, in this order, stopping at the first fresh answer:
1. Consultancy list (partner reference data, then counselor notes, then its Excel)
2. Master list (including facts the AI saved earlier)
3. Live web search by the AI, then SAVE the result (link, fee, scholarship, source URL, date) so the same course is never searched twice
4. Ask the university / agent / portal by email or WhatsApp; when a reply arrives, SAVE it
   - consultancy students: counselor approves each message, or the counselor has switched on auto-send
   - master list: the platform admin approves
The student's WhatsApp message always carries: university, subject, course link, fee, scholarship, IELTS/PTE requirement.

## 3b. Affordable recommendations
- Stage 1 decides which universities the student can apply to (academic profile, IELTS/PTE). Plain code, no AI.
- From that pool, rank by net tuition (fee minus scholarship), then bigger scholarship, then the consultancy's own priority (`src/lib/ranking.ts`).
- Research (web search, flyers, agent inquiries) is spent only on the cheapest few (needed + a small reserve), then the ranking is
  repeated with the course-specific fees that were found. The student's budget flags universities; it never silently removes them.
- Money is always in the destination's currency, per year.

## 3c. Study destinations
- `destinations` table: UK is `active`; Australia, Canada, USA and New Zealand are `coming_soon`. Flipping the status opens one.
- Entry flow: independent students land on the destination boxes; consultancy staff click "New student" to reach the same boxes.
  Choosing an active destination opens the student profile form (education level, academic details, IELTS/PTE, subject, intake, budget).
- Every university belongs to a destination (`country`). Fee fields have currency-neutral names; the currency comes from the destination.
  Each new destination still needs its own rules (visa, finances, language tests) as its own milestone.

## 4. Intake
- Fees, deadlines and scholarships belong to an intake (format `2027-09`).
- Every Excel upload names its intake. A new sheet for a new intake archives the older data (kept as history, not used for search).
- Saved web/agent facts carry an intake and an optional expiry, so stale ones are refreshed only when a student needs them.

## 5. Facts keep their history
- Every value is a row with source, date, verification status and intake. Values are never edited; a new value supersedes the old one.
- Only the field keys in `university_field_catalog` are accepted (forms, Excel mapping, voice entry and AI use the same list).
- Human edits go through `save_university_facts()`; AI web results are written by server code with source type `official_website`.

## 6. Agents and portals
- Agents and portals (name, email, WhatsApp, portal link) belong to a knowledge base, so the master list has its own.
- One agent or portal can serve many universities.

## 7. Who may see what
- Master list data is visible only to platform admins. Consultancies get answers through the server, never a bulk copy.
- Each consultancy sees only its own list, agents, contacts and students.
- Counselor approval for agent inquiries is the default; each counselor may switch on auto-send; the owner may disable auto-send for everyone.

## 8. Students (consultancy mode)
- Counselor-managed student accounts track application, offer, conditions, deposit, CAS, visa, loan documents, document follow-up and deadlines.
- The counselor dashboard shows assigned students, pending applications and CAS, and the nearest deadlines.
