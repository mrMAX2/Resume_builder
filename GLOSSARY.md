# Resume

Language for a resume a person edits and a score from 1 to 100.

## Language

**Resume**:
The job application a person is editing. It holds contact details, a summary, experience, education, skills, and any number of **Custom sections**. It does not hold a **Score**.
_Avoid_: Document, CV

**Section**:
A named part of a **Resume**. Contact, summary, experience, education, and skills keep those titles. The person can hide or reorder any **Section**. A hidden **Section** stays on the **Resume**.
_Avoid_: Block, heading

**Contact**:
The name, email, phone, location, and single link on a **Resume**. Any of them may be blank.
_Avoid_: Header, personal info

**Summary**:
The one block of text on a **Resume**.
_Avoid_: Profile, objective, about

**Experience**:
The roles on a **Resume**.
_Avoid_: Work history, employment

**Role**:
One job in **Experience**, with a title, an organization, dates, and bullets. Dates may be blank.
_Avoid_: Job, position

**Education**:
The schools on a **Resume**.
_Avoid_: Academics, qualifications

**School**:
One school in **Education**, with the school name, a credential, dates, and bullets. Dates may be blank.
_Avoid_: Degree, program

**Skill**:
One named ability on a **Resume**.
_Avoid_: Competency, keyword

**Custom section**:
A **Section** whose title the person chooses. It holds **Entries**.
_Avoid_: Extra section, user section

**Entry**:
One item in a **Custom section**, with a heading, one detail line, and bullets. A hidden **Entry** stays on the **Resume**.
_Avoid_: Item, row

**Score**:
A number from 1 to 100 for a **Resume**. Hidden **Sections** and hidden **Entries** do not count. A **Job description** may be used with it. The **Score** is not part of the **Resume**.
_Avoid_: Rating, grade

**Job description**:
Optional text about a role, used only while producing a **Score**. It is not part of the **Resume**.
_Avoid_: Posting, JD, target role
