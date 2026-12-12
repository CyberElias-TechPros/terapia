# terapia
> **Naming decision (locked):** **AceMinds** = Computer-Based Testing exam platform (Product 01). **Terapia** = CBT mental wellness platform (Product 02). See `docs/README.md` for the build-ready plan.

Two-product development blueprint
We're going to build two independent software products, each with its own identity, users, application experience, database, business model and development lifecycle.

They can share selected technical infrastructure and development tools, but they must not become one application with two unrelated modules.

This distinction is important because Computer-Based Testing and Cognitive Behavioural Therapy have very different requirements, especially around data security, user experience, professional oversight and safety.
Product 01
Education technology

AceMinds
Computer-Based Testing & Examination Preparation








schooldeck.tech


Prepare smarter. Practice better. Achieve more.

A Nigerian examination preparation ecosystem supporting JAMB, WAEC, NECO, Post-UTME and eventually other examinations.

Primary users: Students, schools, teachers and administrators.
Business model: Freemium, premium subscriptions and institutional plans.

Product 02
Digital mental wellness

Terapia — CBT Mental Wellness Platform
Cognitive Behavioural Therapy & Guided Self-Development








dribbble.com


Understand yourself. Change your patterns. Build healthier habits.

A guided CBT learning and self-help platform featuring educational pathways, thought records, emotional awareness, journaling and structured exercises.

Primary users: Adults, university students and people interested in psychological self-development.
Business model: Freemium, premium programmes and potential professional partnerships.


The examination product is AceMinds. The mental wellness product is Terapia.

The original document already establishes the distinction between the two product concepts, including their different features, technical requirements and operational responsibilities. 
Pasted text(5).txt
 Pasted text(5).txt


1. Overall technology strategy
My recommendation is to create a shared engineering foundation while keeping the two products independently deployable.
Recommended stack
Layer	Technology	Purpose
Web frontend	React + TypeScript + Vite	Web applications
Mobile	React Native + Expo	Android and iOS
UI	MUI / NativeWind	Consistent interfaces
Animation	Framer Motion / Reanimated	Motion and interaction
Backend	Supabase	Authentication and backend services
Database	PostgreSQL	Structured application data
Server functions	Supabase Edge Functions	Trusted business logic
File storage	Supabase Storage	Media and documents
Payments	Paystack	Nigerian subscriptions
Web hosting	Cloudflare Pages	Web deployment
API infrastructure	Cloudflare Workers	Edge services where needed
Analytics	PostHog	Product analytics
Error monitoring	Sentry	Application monitoring
Source control	GitHub	Code and CI/CD

This adapts the technology direction in your original AceMinds proposal while incorporating your preferred React, Cloudflare and production-oriented development approach.

For the therapy product, we will apply additional privacy and clinical safety controls. The proposed technology stack is subject to a security, privacy and vendor suitability review before sensitive health information is stored.
Shared engineering versus separate products
Shared engineering foundation

Development tools · CI/CD · Design principles · Testing conventions

AceMinds

Exam frontend, API, database, content, subscriptions and administration.


Mental terapia

Therapy frontend, API, database, clinical content, privacy and safety.



Independent production environments

Separate deployments · Separate databases · Separate credentials · Separate user permissions


Important architectural rule: Never put personal mental health journals and examination records in the same database simply because the products share a developer or owner.
2. Product architecture: AceMinds examination platform
Pasted text(5).txt
2.1 Product structure
AceMinds should have four main application experiences.
Student application

Android, iOS and web
- Student registration and onboarding.
- Examination selection.
- Question practice.
- Full CBT simulations.
- Past question library.
- Results and performance analytics.
- Study recommendations.
- Subscription management.


Administration portal

- User and account management.
- Examination board management.
- Question creation and editing.
- Bulk question imports.
- Content review and approval.
- Subscription and payment management.
- Reports and audit logs.


Teacher and school portal

- School registration.
- Teacher accounts.
- Student groups.
- Assignments and practice tests.
- Class performance.
- School reports.


Content management system

- Subjects and topics.
- Question bank.
- Question versions.
- Explanations and answer keys.
- Images, diagrams and audio.
- Examination templates.
- Publishing workflow.


The school portal can be introduced after the initial student-facing MVP.
2.2 Examination categories
The architecture should be examination-board independent.
Examination	Initial support
JAMB UTME	Priority launch
WAEC	Phase 2
NECO	Phase 2
Post-UTME	Phase 3
NABTEB	Future
IELTS / TOEFL	Future
Professional examinations	Future

The question bank should use:

Examination Board → Examination Type → Subject → Topic → Question

JAMB, WAEC and NECO must not have separately hardcoded question engines. Their examination rules should be configurable. 
Pasted text(5).txt

2.3 Core application modules
Module	MVP	Later
Authentication	Yes	Advanced login
Student profiles	Yes	More personalisation
Question bank	Yes	AI-assisted authoring
Practice engine	Yes	Adaptive practice
CBT engine	Yes	Advanced exam formats
Scoring	Yes	Advanced analytics
Results dashboard	Yes	Predictive insights
Subscriptions	Yes	School billing
AI tutor	Later	Yes
School management	Later	Yes
Leaderboards	Later	Yes

2.4 The CBT engine
This is the most important technical component.








bidb.itu.edu.tr


The engine should provide:
- Countdown timer.
- Multiple-choice questions.
- Previous and next navigation.
- Question-number navigation.
- Answered/unanswered indicators.
- Flag for review.
- Automatic answer saving.
- Examination restoration after interruption.
- Examination submission.
- Automatic submission at expiry.
- Randomised questions and options where appropriate.
- Mathematical notation, images and diagrams.
- Objective and theory questions for applicable examination types.
Three distinct modes:
Mode	Feedback
Practice	Immediate answers and explanations
Timed practice	Feedback according to selected settings
Full mock exam	Results after submission

Critical examination-engine rules
1. Examination sessions are created and controlled by the backend.
2. Deadlines are server-generated.
3. Answers are saved progressively.
4. Correct answers are never sent to the client during a protected examination.
5. Scoring takes place on the server.
6. Previously submitted examinations preserve their original question versions.
7. Interrupted sessions can be restored without corrupting answers.
These requirements follow the original blueprint's examination integrity recommendations. 
Pasted text(5).txt


3. AceMinds database architecture
I recommend PostgreSQL with Supabase.

The schema should be modular and capable of supporting additional examination authorities without restructuring the entire database.
3.1 Core database tables
Database table	Responsibility
profiles	Student information
user_roles	Student, admin, teacher roles
exam_boards	JAMB, WAEC, NECO
exam_types	UTME, SSCE, etc.
subjects	Examination subjects
exam_subjects	Subjects available per examination
topics	Subject topics and subtopics
questions	Question content
question_versions	Immutable published versions
question_options	Available answers
question_assets	Images, diagrams and media
question_sources	Source and licensing records
question_reviews	Reviewer approvals
mock_templates	Examination configurations
mock_sections	Examination sections
exam_sessions	Student examination attempts
session_questions	Assigned question snapshots
responses	Student answers
exam_results	Final scores
result_breakdowns	Subject and topic performance
plans	Subscription plans
subscriptions	Student subscriptions
payment_transactions	Payment history
schools	Institution records
classes	School groups
class_members	Student membership
assignments	Assigned assessments
audit_logs	Administrative actions

3.2 Database relationship
#chatgpt-mermaid-_r_dq_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(13, 13, 13);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-_r_dq_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-_r_dq_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-_r_dq_ .error-icon{fill:rgb(243, 243, 243);}#chatgpt-mermaid-_r_dq_ .error-text{fill:rgb(13, 13, 13);stroke:rgb(13, 13, 13);}#chatgpt-mermaid-_r_dq_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-_r_dq_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-_r_dq_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-_r_dq_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-_r_dq_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-_r_dq_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-_r_dq_ .marker{fill:rgb(143, 143, 143);stroke:rgb(143, 143, 143);}#chatgpt-mermaid-_r_dq_ .marker.cross{stroke:rgb(143, 143, 143);}#chatgpt-mermaid-_r_dq_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-_r_dq_ p{margin:0;}#chatgpt-mermaid-_r_dq_ .entityBox{fill:rgb(222, 234, 251);stroke:rgb(83, 154, 248);}#chatgpt-mermaid-_r_dq_ .relationshipLabelBox{fill:rgb(243, 243, 243);opacity:0.7;background-color:rgb(243, 243, 243);}#chatgpt-mermaid-_r_dq_ .relationshipLabelBox rect{opacity:0.5;}#chatgpt-mermaid-_r_dq_ .labelBkg{background-color:rgba(243, 243, 243, 0.5);}#chatgpt-mermaid-_r_dq_ .edgeLabel{background-color:rgb(252, 252, 252);}#chatgpt-mermaid-_r_dq_ .edgeLabel .label rect{fill:rgb(252, 252, 252);}#chatgpt-mermaid-_r_dq_ .edgeLabel .label text{fill:rgb(13, 13, 13);}#chatgpt-mermaid-_r_dq_ .edgeLabel .label{fill:rgb(83, 154, 248);font-size:14px;}#chatgpt-mermaid-_r_dq_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(13, 13, 13);}#chatgpt-mermaid-_r_dq_ .edge-pattern-dashed{stroke-dasharray:8,8;}#chatgpt-mermaid-_r_dq_ .node rect,#chatgpt-mermaid-_r_dq_ .node circle,#chatgpt-mermaid-_r_dq_ .node ellipse,#chatgpt-mermaid-_r_dq_ .node polygon{fill:rgb(222, 234, 251);stroke:rgb(83, 154, 248);stroke-width:1px;}#chatgpt-mermaid-_r_dq_ .relationshipLine{stroke:rgb(143, 143, 143);stroke-width:1px;fill:none;}#chatgpt-mermaid-_r_dq_ .marker{fill:none!important;stroke:rgb(143, 143, 143)!important;stroke-width:1;}#chatgpt-mermaid-_r_dq_ [data-look=neo].labelBkg{background-color:rgba(243, 243, 243, 0.5);}#chatgpt-mermaid-_r_dq_ .node .neo-node{stroke:rgb(83, 154, 248);}#chatgpt-mermaid-_r_dq_ [data-look="neo"].node rect,#chatgpt-mermaid-_r_dq_ [data-look="neo"].cluster rect,#chatgpt-mermaid-_r_dq_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-_r_dq_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_dq_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-_r_dq_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-_r_dq_-gradient);stroke-width:1px;}#chatgpt-mermaid-_r_dq_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_dq_ [data-look="neo"].node .neo-line path{stroke:rgb(83, 154, 248);filter:none;}#chatgpt-mermaid-_r_dq_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-_r_dq_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_dq_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-_r_dq_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-_r_dq_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_dq_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-_r_dq_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_dq_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}PROFILESEXAM_SESSIONSEXAM_BOARDSEXAM_TYPESEXAM_SUBJECTSSUBJECTSTOPICSQUESTIONSQUESTION_VERSIONSQUESTION_OPTIONSMOCK_TEMPLATESMOCK_SECTIONSSESSION_QUESTIONSRESPONSESEXAM_RESULTSRESULT_BREAKDOWNSSUBSCRIPTIONSPLANStakesdefinessupportsincluded_incontainscontainsversionshascontainsconfiguresassignsreceivesproducescontainsownsdefines





3.3 Additional database requirements
I would add several improvements to the original starter schema:
- Immutable question versions.
- A dedicated examination configuration system.
- Separate question and answer-key permissions.
- Multiple response types.
- Examination event logging.
- Transaction-safe answer submission.
- Idempotent scoring and submission.
- Content licensing and source tracking.
- Question review and approval history.
This is important because a question can be corrected after publication, but an old student's examination must still be marked against the exact version they received.
3.4 Examination API
The backend should expose clearly separated operations:
/auth/register
/auth/login

/examinations
/examinations/:id/subjects

/practice/start
/practice/:id/answer
/practice/:id/submit

/mock/start
/mock/:id/questions
/mock/:id/answer
/mock/:id/flag
/mock/:id/submit
/mock/:id/restore

/results
/results/:id
/performance

/subscriptions
/payments/initialize
/payments/verify

/admin/questions
/admin/questions/import
/admin/questions/review
/admin/questions/publish


The exact API contracts will be defined during implementation.

4. Product architecture: Cognitive Behavioural Therapy platform

Pasted text(5).txt
 Pasted text(5).txt

This product needs a fundamentally different design philosophy.

It should not feel like a generic chatbot, a social media application or a collection of motivational quotes.

It should be a structured, supportive, private learning and self-help environment built around established CBT principles.
4.1 Recommended initial product direction
I recommend starting with:
Recommended MVP direction
A structured CBT learning and self-help application, with optional AI assistance introduced later.

Why?
- It establishes a clear therapeutic learning experience.
- Its content can be reviewed by qualified professionals.
- Its core functionality does not depend on generative AI.
- It is easier to validate and test.
- It reduces the initial clinical and technical risks of AI-assisted interactions.
The app should not claim to diagnose or treat mental health conditions or replace a qualified mental health professional.
4.2 Application experiences
User application

- Welcome and onboarding.
- Personal goals.
- Daily mood check-in.
- CBT learning pathways.
- Interactive exercises.
- Digital journal.
- Thought records.
- Progress tracking.
- Personal reflections.
- Privacy controls.


CBT learning library

- CBT fundamentals.
- Automatic thoughts.
- Cognitive distortions.
- Cognitive restructuring.
- Behavioural activation.
- Emotional awareness.
- Problem-solving.
- Relapse prevention.


Clinical content administration

- Lesson creation.
- Exercise management.
- Content review.
- Clinical approval.
- Evidence and references.
- Content version control.
- Safety review.


Operations and administration

- Account management.
- Subscription management.
- Consent management.
- Support requests.
- Security auditing.
- Incident management.
- System configuration.


A professional or therapist portal can be a later expansion, but it should not automatically grant professionals access to private journals.
4.3 CBT learning architecture
The application should organise learning into progressive levels.
Level 01
Understanding yourself

Thoughts, feelings, behaviour and the CBT model.


Level 02
Recognising patterns

Automatic thoughts, triggers and cognitive distortions.


Level 03
Changing perspectives

Evidence examination and balanced thinking.


Level 04
Changing behaviours

Behavioural activation, problem-solving and appropriately designed behavioural experiments.


Level 05
Building independence

Independent CBT practice and relapse-prevention skills.


These levels should support flexible progression rather than forcing every user through an identical therapeutic pathway. 
Pasted text(5).txt

4.4 CBT intervention library
The first version should include the following interactive tools.










Thought records

Examine thoughts, evidence and balanced alternatives.











CBT triangle

Understand connections between thoughts, feelings and behaviour.











Mood tracking

Record emotional experiences and personal reflections.











Activity planning

Schedule meaningful activities and manageable goals.











Thinking patterns

Learn to recognise common cognitive distortions.











Guided journaling

Reflect on experiences using structured prompts.


Other exercises can include problem-solving, worry postponement, graded tasks and relapse-prevention planning.

Each exercise should have instructions, intended outcomes, examples, completion criteria, follow-up activities and safety considerations. It should be reviewed by an appropriately qualified professional before publication. 
Pasted text(5).txt

4.5 AI assistant: later phase
The AI assistant should be a carefully constrained feature, not the central therapeutic authority.

Permitted functions could include:
- Explaining CBT concepts.
- Guiding users through approved thought records.
- Explaining cognitive distortions.
- Helping organise personal reflections.
- Finding relevant educational lessons.
- Summarising completed exercises.
- Providing approved examples.
It must not independently diagnose users, prescribe medication or present unreviewed interventions as clinically validated.

The system also needs explicit safeguards for crisis-related conversations. Automated detection cannot be its only crisis response mechanism. 
Pasted text(5).txt


5. Mental terapia database architecture
Unlike AceMinds's examination database, this database will hold highly sensitive personal information.

The default access policy should be extremely restrictive.
5.1 Proposed database tables
Table	Purpose
profiles	User profiles
user_preferences	Personal preferences
consent_records	Consent and withdrawal history
clinical_content_versions	Approved content versions
pathways	CBT learning pathways
courses	CBT programmes
modules	Programme modules
lessons	Educational lessons
exercises	Approved exercises
exercise_steps	Individual exercise instructions
exercise_sessions	User exercise attempts
exercise_responses	User exercise answers
thought_records	Cognitive thought records
mood_entries	Mood check-ins
journal_entries	Personal journals
journal_tags	Journal categorisation
user_goals	Personal goals
activities	Planned activities
activity_completions	Completed activities
lesson_progress	Learning progress
exercise_progress	Exercise progress
notifications	Reminder settings
ai_conversations	Optional AI history
ai_messages	Conversation messages
subscriptions	Memberships
payment_transactions	Payments
support_requests	Support cases
clinical_reviews	Professional approvals
audit_logs	Security and administrative events

5.2 Database relationships
#chatgpt-mermaid-_r_ge_{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;fill:rgb(13, 13, 13);}@keyframes edge-animation-frame{from{stroke-dashoffset:0;}}@keyframes dash{to{stroke-dashoffset:0;}}#chatgpt-mermaid-_r_ge_ .edge-animation-slow{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 50s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-_r_ge_ .edge-animation-fast{stroke-dasharray:9,5!important;stroke-dashoffset:900;animation:dash 20s linear infinite;stroke-linecap:round;}#chatgpt-mermaid-_r_ge_ .error-icon{fill:rgb(243, 243, 243);}#chatgpt-mermaid-_r_ge_ .error-text{fill:rgb(13, 13, 13);stroke:rgb(13, 13, 13);}#chatgpt-mermaid-_r_ge_ .edge-thickness-normal{stroke-width:1px;}#chatgpt-mermaid-_r_ge_ .edge-thickness-thick{stroke-width:3.5px;}#chatgpt-mermaid-_r_ge_ .edge-pattern-solid{stroke-dasharray:0;}#chatgpt-mermaid-_r_ge_ .edge-thickness-invisible{stroke-width:0;fill:none;}#chatgpt-mermaid-_r_ge_ .edge-pattern-dashed{stroke-dasharray:3;}#chatgpt-mermaid-_r_ge_ .edge-pattern-dotted{stroke-dasharray:2;}#chatgpt-mermaid-_r_ge_ .marker{fill:rgb(143, 143, 143);stroke:rgb(143, 143, 143);}#chatgpt-mermaid-_r_ge_ .marker.cross{stroke:rgb(143, 143, 143);}#chatgpt-mermaid-_r_ge_ svg{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";font-size:16px;}#chatgpt-mermaid-_r_ge_ p{margin:0;}#chatgpt-mermaid-_r_ge_ .entityBox{fill:rgb(222, 234, 251);stroke:rgb(83, 154, 248);}#chatgpt-mermaid-_r_ge_ .relationshipLabelBox{fill:rgb(243, 243, 243);opacity:0.7;background-color:rgb(243, 243, 243);}#chatgpt-mermaid-_r_ge_ .relationshipLabelBox rect{opacity:0.5;}#chatgpt-mermaid-_r_ge_ .labelBkg{background-color:rgba(243, 243, 243, 0.5);}#chatgpt-mermaid-_r_ge_ .edgeLabel{background-color:rgb(252, 252, 252);}#chatgpt-mermaid-_r_ge_ .edgeLabel .label rect{fill:rgb(252, 252, 252);}#chatgpt-mermaid-_r_ge_ .edgeLabel .label text{fill:rgb(13, 13, 13);}#chatgpt-mermaid-_r_ge_ .edgeLabel .label{fill:rgb(83, 154, 248);font-size:14px;}#chatgpt-mermaid-_r_ge_ .label{font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";color:rgb(13, 13, 13);}#chatgpt-mermaid-_r_ge_ .edge-pattern-dashed{stroke-dasharray:8,8;}#chatgpt-mermaid-_r_ge_ .node rect,#chatgpt-mermaid-_r_ge_ .node circle,#chatgpt-mermaid-_r_ge_ .node ellipse,#chatgpt-mermaid-_r_ge_ .node polygon{fill:rgb(222, 234, 251);stroke:rgb(83, 154, 248);stroke-width:1px;}#chatgpt-mermaid-_r_ge_ .relationshipLine{stroke:rgb(143, 143, 143);stroke-width:1px;fill:none;}#chatgpt-mermaid-_r_ge_ .marker{fill:none!important;stroke:rgb(143, 143, 143)!important;stroke-width:1;}#chatgpt-mermaid-_r_ge_ [data-look=neo].labelBkg{background-color:rgba(243, 243, 243, 0.5);}#chatgpt-mermaid-_r_ge_ .node .neo-node{stroke:rgb(83, 154, 248);}#chatgpt-mermaid-_r_ge_ [data-look="neo"].node rect,#chatgpt-mermaid-_r_ge_ [data-look="neo"].cluster rect,#chatgpt-mermaid-_r_ge_ [data-look="neo"].node polygon{stroke:url(#chatgpt-mermaid-_r_ge_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_ge_ [data-look="neo"].swimlane.cluster rect{filter:none;}#chatgpt-mermaid-_r_ge_ [data-look="neo"].node path{stroke:url(#chatgpt-mermaid-_r_ge_-gradient);stroke-width:1px;}#chatgpt-mermaid-_r_ge_ [data-look="neo"].node .outer-path{filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_ge_ [data-look="neo"].node .neo-line path{stroke:rgb(83, 154, 248);filter:none;}#chatgpt-mermaid-_r_ge_ [data-look="neo"].node circle{stroke:url(#chatgpt-mermaid-_r_ge_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_ge_ [data-look="neo"].node circle .state-start{fill:#000000;}#chatgpt-mermaid-_r_ge_ [data-look="neo"].icon-shape .icon{fill:url(#chatgpt-mermaid-_r_ge_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_ge_ [data-look="neo"].icon-shape .icon-neo path{stroke:url(#chatgpt-mermaid-_r_ge_-gradient);filter:drop-shadow( 1px 2px 2px rgba(185,185,185,1));}#chatgpt-mermaid-_r_ge_ :root{--mermaid-font-family:-apple-system-body,ui-sans-serif,-apple-system,system-ui,"Segoe UI",Helvetica,"Apple Color Emoji",Arial,sans-serif,"Segoe UI Emoji","Segoe UI Symbol";}PROFILESCONSENT_RECORDSMOOD_ENTRIESJOURNAL_ENTRIESTHOUGHT_RECORDSEXERCISE_SESSIONSUSER_GOALSSUBSCRIPTIONSPATHWAYSCOURSESMODULESLESSONSLESSON_PROGRESSEXERCISESEXERCISE_STEPSEXERCISE_RESPONSESAI_CONVERSATIONSAI_MESSAGESACTIVITY_COMPLETIONSACTIVITIESAUDIT_LOGSgivesrecordswritescreatescompletessetsownscontainscontainscontainstracksdefinesstartsstoresownscontainsrecordssupportsgenerates





5.3 Sensitive data architecture
I would introduce separate security boundaries for:
- Identity and authentication.
- Personal reflections and journals.
- Mood and emotional records.
- Therapeutic exercise responses.
- AI conversation history.
- Billing information.
- Clinical content and administration.
The system should enforce:
1. Row Level Security.
2. Encryption in transit and at rest.
3. Strict administrative permissions.
4. Minimal collection of personal information.
5. Explicit consent where required.
6. Data export and account deletion.
7. Configurable retention policies.
8. Restricted AI access to private information.
9. Secure backups.
10. Audit trails for privileged access.
Do not expose private journal content to administrators or AI by default. 
Pasted text(5).txt


6. User experience and design systems
The products should not look alike.

They should share engineering quality, not visual identity.
AceMinds — Examination platform








dribbble.com


- Confident and energetic.
- High-information-density layouts where useful.
- Excellent readability.
- Fast navigation.
- Distraction-free examination interface.
- Responsive student dashboard.

Mental terapia platform








dribbble.com


- Calm and reassuring.
- Spacious layouts.
- Gentle animations.
- Comfortable typography.
- Private-feeling interactions.
- No guilt-based engagement mechanics.


Screen inventory
AceMinds	Mental terapia
Landing page	Landing page
Registration	Registration and consent
Student onboarding	Wellness onboarding
Student dashboard	Personal dashboard
Examination library	CBT pathways
Subject selection	Learning library
Topic practice	Lesson reader
CBT examination	Guided exercises
Examination results	Thought records
Performance analytics	Mood history
Subscription	Personal journal
Profile and settings	Goals and activities
Admin dashboard	Clinical CMS
School portal	Operations portal

Both applications should be mobile-first, accessible, responsive and usable on lower-end Android devices.
7. Development roadmap
I recommend treating this as two separate development projects with a shared engineering preparation phase.

We can develop them in parallel at the planning and design stages, but I would not launch both simultaneously. The examination product has fewer clinical dependencies, so it is a sensible first launch candidate.
7.1 Project timeline
Shared preparation
Weeks 1–2
- Finalise both product requirements.
- Establish separate brand identities.
- Define user journeys.
- Design architecture.
- Set up GitHub repositories.
- Configure development and staging environments.
- Define database and security standards.
  
  Project A — AceMinds
  Weeks 3–14
  | Period | Deliverable |
  |---|---|
  | 3–4 | Authentication, profiles, dashboard |
  | 5–6 | Question bank and admin CMS |
  | 7–9 | CBT engine and scoring |
  | 10–11 | Results and performance analytics |
  | 12 | Paystack and subscriptions |
  | 13 | Security, performance and QA |
  | 14 | Closed beta and launch |
  
  Project B — Mental terapia
  Weeks 15–28
  | Period | Deliverable |
  |---|---|
  | 15–16 | Clinical requirements and design |
  | 17–18 | Authentication, consent and privacy |
  | 19–20 | CBT learning pathways and CMS |
  | 21–22 | Thought records and guided exercises |
  | 23–24 | Mood tracking, journal and progress |
  | 25 | Subscriptions and notifications |
  | 26–27 | Clinical review, security and QA |
  | 28 | Controlled beta and launch readiness |

These are planning estimates, not guaranteed delivery dates. The therapy product may require additional time for clinical review, safety testing and privacy assurance.

The original examination blueprint proposed a 12-week MVP, while the mental wellness blueprint advocates staged discovery, clinical governance, development and validation. 
Pasted text(5).txt
 Pasted text(5).txt

7.2 MVP feature boundaries
Do not confuse the complete long-term product vision with what we need to launch.
Feature	AceMinds MVP	Terapia MVP
Authentication	Yes	Yes
User profiles	Yes	Yes
Main dashboard	Yes	Yes
Core content library	Questions	CBT lessons
Interactive experience	CBT examinations	Guided CBT exercises
History	Exam attempts	Exercise and journal history
Analytics	Scores and subjects	Learning and self-reported progress
Admin CMS	Yes	Yes
Payments	Yes	Yes
AI	No	No initially
Offline support	Practice content	Selected educational content
Professional portal	Later	Later
Institutional portal	Later	Not initially

For the terapia MVP, mood tracking and journaling should be optional, and the application must clearly explain its limits and how users can obtain professional support.
7.3 What comes after MVP?
AceMinds — expansion
1. WAEC and NECO content expansion.
2. Advanced examination configurations.
3. School and teacher portal.
4. AI-assisted educational explanations.
5. Adaptive practice.
6. Leaderboards and achievements.
7. Offline question bank.
8. Institutional licensing.
Mental terapia — expansion
1. Additional CBT programmes.
2. Personalised learning recommendations.
3. Carefully controlled AI learning assistant.
4. Professional referrals.
5. Optional therapist-supported features.
6. More languages and localised examples.
7. Additional evidence-based therapeutic approaches.
8. Professional and organisational partnerships.

8. Monetisation architecture
Both products should have their own subscription systems, even if they share Paystack as the payment provider.
AceMinds
Plan	Suggested offering
Free	Limited daily practice
Basic	Expanded question access
Premium	Full mock exams, explanations and analytics
School	Bulk student accounts and reporting

The original proposal included experimental prices of ₦1,500 monthly, ₦3,500 quarterly and ₦10,000 annually. These should be tested with actual students rather than treated as final prices. 
Pasted text(5).txt

Mental terapia
Plan	Suggested offering
Free	Introductory CBT lessons and basic exercises
Premium	Full learning programmes and exercise library
Advanced	Additional guided programmes and personal tools
Professional partnership	Carefully governed professional-supported services

Avoid monetisation mechanisms that pressure emotionally vulnerable users into purchasing subscriptions.
Shared payment architecture
Both applications should implement:
- Payment initialisation.
- Server-side verification.
- Webhook verification.
- Subscription entitlements.
- Renewal and expiration handling.
- Failed payment handling.
- Transaction history.
- Refund processing.
- Subscription cancellation.
Keep the products' plans, customers and entitlements separate.

9. Security, compliance and quality assurance
This is not something we leave until the end.
AceMinds security
- Row Level Security.
- Role-based permissions.
- Server-side scoring.
- Protected answer keys.
- Secure question publication.
- Payment verification.
- Examination session integrity.
- Audit trails.
- Backups and recovery.
- Content licensing records.
Mental terapia security and clinical governance
- Explicit consent.
- Strict access restrictions.
- Encryption.
- Data minimisation.
- Retention and deletion policies.
- AI safety controls.
- Crisis escalation procedures.
- Clinical content approval.
- Professional review of interventions.
- Incident management.
- Privacy impact assessment.
For both products, we need to account for Nigerian data protection requirements. The terapia application needs particular attention because mental health information is highly sensitive. We should obtain appropriate legal and privacy advice before public release.

Useful official resources:
- Nigeria Data Protection Commission
- OWASP Application Security Verification Standard
- JAMB official website
- WAEC official website
- NECO official website
Production-readiness gates
Neither product should launch until it passes its own checklist.
Test area	AceMinds	Terapia
Functional testing	Required	Required
Authentication testing	Required	Required
Access control testing	Required	Required
Payment testing	Required	Required
Mobile compatibility	Required	Required
Accessibility	Required	Required
Performance testing	Required	Required
Privacy testing	Required	Critical
Content review	Subject experts	Clinical professionals
Incident procedures	Required	Required
Backup restoration	Required	Required


10. GitHub project organisation
I recommend one organisation with two independent repositories and a small shared engineering repository.

cyberelias-products/
│
├── aceminds-platform/  # exam (AceMinds)
│   ├── apps/
│   │   ├── web/
│   │   ├── mobile/
│   │   └── admin/
│   │
│   ├── packages/
│   │   ├── exam-engine/
│   │   ├── question-bank/
│   │   ├── api-client/
│   │   ├── validation/
│   │   └── shared-types/
│   │
│   ├── supabase/
│   │   ├── migrations/
│   │   ├── functions/
│   │   ├── policies/
│   │   └── seed/
│   │
│   └── docs/
│
├── terapia-platform/  # wellness (Terapia)
│   ├── apps/
│   │   ├── web/
│   │   ├── mobile/
│   │   └── admin/
│   │
│   ├── packages/
│   │   ├── cbt-content/
│   │   ├── exercise-engine/
│   │   ├── privacy/
│   │   ├── safety/
│   │   └── shared-types/
│   │
│   ├── supabase/
│   │   ├── migrations/
│   │   ├── functions/
│   │   ├── policies/
│   │   └── seed/
│   │
│   └── docs/
│
└── engineering-foundation/
    ├── design-guidelines/
    ├── testing-standards/
    ├── ci-cd/
    ├── development-guides/
    └── security-standards/



The two product repositories must be independently buildable and deployable. Shared packages should contain reusable engineering utilities, not domain-specific examination or mental health data.

11. How we will actually build these applications
I recommend a disciplined, file-by-file development workflow.

For each project:
1. Finalise the product requirements document.
2. Establish the complete design system.
3. Define every screen and its behaviour.
4. Finalise database architecture.
5. Create database migrations.
6. Implement authentication and authorisation.
7. Build core application modules.
8. Connect backend services.
9. Implement payment functionality.
10. Run automated and manual testing.
11. Complete security and performance audits.
12. Deploy staging.
13. Conduct beta testing.
14. Deploy production.
We will maintain:
- TypeScript strict mode.
- Reusable components.
- Consistent naming conventions.
- Input validation.
- Proper error handling.
- Database migrations.
- Automated testing.
- Documentation.
- Environment separation.
- Secure secrets management.
- CI/CD pipelines.
I also recommend a rule: No feature is considered complete just because its interface looks finished. It must have working backend logic, validation, permissions, error handling and tests.
12. Success metrics
We should measure whether each product delivers its intended value.

AceMinds
- Student registration completion.
- First practice completion.
- Questions attempted per student.
- Mock examinations completed.
- Improvement across repeated assessments.
- Weekly active students.
- Free-to-premium conversion.
- Subscription renewal.
- Question accuracy and content correction rates.
Mental terapia
- Onboarding completion.
- Lessons completed.
- Exercises completed.
- Self-reported usefulness.
- User-reported progress.
- Continued voluntary engagement.
- Privacy and safety incidents.
- Professional content-review outcomes.
For the terapia application, increased screen time or more journal entries should never be treated as proof of psychological improvement.

13. Decisions to establish before development
There are a few remaining product decisions. I have established sensible defaults below, so we don't need to delay the project.
Decision	My proposed direction
Examination product name	AceMinds (locked)
Wellness product name	Terapia (locked)
Web technology	React + TypeScript + Vite
Mobile technology	React Native + Expo
Backend	Supabase
Database	Separate PostgreSQL databases
Hosting	Cloudflare
Payment	Paystack
Development	AI-assisted, production-oriented
Architecture	Modular monolith per product
First launch	AceMinds
Second launch	Mental terapia

Initial project milestones
Two-product implementation tracker
Overall progress
0/10



Planning
[ ] Finalise both product requirements documents
[ ] Choose the second product's brand name

Design
[ ] Create both visual identity systems
[ ] Complete both screen inventories and user journeys

Engineering
[ ] Create GitHub repositories
[ ] Configure development environments

AceMinds
[ ] Design AceMinds database and migrations
[ ] Build AceMinds MVP

Terapia
[ ] Design terapia database and privacy architecture
[ ] Build terapia MVP

Reset checklist
My recommendation for our next step
Before coding, I want us to produce two formal documents:
1. AceMinds — Master Product Requirements & Technical Specification.
2. Terapia (Wellness) — Master Product Requirements & Clinical-Technical Specification.
Each should be detailed enough that a developer, designer, QA engineer or AI coding agent can work from it without having to guess what a feature should do.

The documents will include screen-by-screen requirements, user stories, acceptance criteria, database specifications, APIs, workflows, permissions, security, testing and deployment requirements.

One decision to make now: Should we keep AceMinds as the official name of the examination platform and develop an entirely new name and brand identity for the mental wellness application?

My recommendation is yes. This gives both products independent identities and avoids confusing examination preparation with mental health support.
cbt
That's actually a very promising business idea, especially for the Nigerian education market.

I'd approach it as a Nigerian CBT practice and exam preparation platform where students can prepare for JAMB UTME, WAEC, NECO and eventually other entrance examinations.

The important thing is not just to build an app that displays questions. You want to build a platform that helps students improve their scores, understand their weaknesses and become comfortable with computer-based examinations.

Let's break it down.

1. The product idea

MindMaze | Empowering Students Across Nigeria

Guest Article: List EdTech Startups in Nigeria and What They Do | by Wennovation Hub | Medium

Teaching and Learning Technology | Sherpath® | Elsevier

ExamPrep NG

Proposed product conceptPractice. Improve. Pass.

A platform where students can:

- Practice thousands of examination questions.
- Take timed CBT simulations.
- See instant results and explanations.
- Track their performance.
- Identify weak subjects and topics.
- Prepare for upcoming examinations.

2. Examinations to support

I'd build the platform to support multiple examination types from the beginning, even if you launch with just one.

UTME Results: Why 18 States may have their exam results cancelled | Nigeria News

JAMB UTME

- Use of English
- Mathematics
- Physics
- Chemistry
- Biology
- Economics and other subjects

Current Timetable | The West African Examinations Council

WAEC

- English Language
- Mathematics
- Biology
- Chemistry
- Physics
- Government, Literature, etc.

National Examinations Council (NECO) (@Neconigeria) on X

NECO

- Core subjects
- Science subjects
- Commercial subjects
- Arts subjects

Later, you can add:

- Post-UTME
- NABTEB
- IELTS
- School entrance examinations

3. Essential features

These are the features I'd prioritize.

A. CBT examination interface

E-Sınav Sistemi

bidb.itu.edu.tr (https://bidb.itu.edu.tr/hizmetler/yazilim-hizmetleri/esinav?utm_source=chatgpt.com)

This is the heart of the application.

Students should experience something similar to the actual CBT environment.

Features:

- Countdown timer.
- Multiple-choice questions (A, B, C, D).
- Next and previous buttons.
- Question navigation panel.
- Mark questions for review.
- Submit examination.
- Automatic submission when time expires.
- Randomized questions and options where appropriate.

B. Practice mode

MCAT Practice Tests & Prep Course Online – Grad Prep

gradprep.com (https://www.gradprep.com/products/mcat-test-prep?utm_source=chatgpt.com)

Unlike examination mode, students can practice without pressure.

Features:

- Practice by subject.
- Practice by topic.
- Practice by year.
- See correct answers immediately.
- Read detailed explanations.
- Retry incorrect questions.

C. Performance dashboard

Scholaro :: Home

crackyourexams.com (https://www.crackyourexams.com/?utm_source=chatgpt.com)

Students should see:

- Average score.
- Total questions attempted.
- Subject performance.
- Strongest and weakest topics.
- Improvement over time.
- Examination history.

D. Past questions library

This could become one of your biggest selling points.

Organize questions using:

Exam → Year → Subject → Topic → Question

For example:

JAMB → 2024 → Mathematics → Algebra → Question 1

Each question should ideally have:

- Question text.
- Options.
- Correct answer.
- Explanation.
- Subject.
- Topic.
- Exam type.
- Year.
- Difficulty level.

Make sure you have the rights or appropriate permission to distribute any past examination materials.

4. How the app should look

I'd use a clean, modern interface.

Here is a proposed student dashboard:

ExamPrep NG

WELCOME BACK

Ready to improve your score?

Your next practice session starts here.

YOUR LAST MOCK SCORE

265

/ 400

Illustrative dashboard data

Choose your examination

JAMB UTME

Practice and mock exams

WAEC

Past questions and practice

NECO

Subject preparation

Daily Challenge

Test yourself daily

Your learning activity

Questions answered this week

120

Illustrative prototype, not live student data.

5. How you can make money

I would use a freemium business model.

Plan | Features
Free | Limited daily practice
Basic | More practice questions and explanations
Premium | Unlimited practice, mock exams and analytics
School | Bulk student accounts and teacher dashboards

Possible starting prices to test:

- Free: ₦0
- Monthly: ₦1,500
- Quarterly: ₦3,500
- Annual: ₦10,000

These are proposed prices, not verified market rates.

You could also earn from school subscriptions and institutional partnerships.

6. Technology I'd recommend

For a scalable product:

Component | Technology
Mobile app | Flutter
Web application | Next.js
Backend | Supabase
Database | PostgreSQL
Authentication | Supabase Auth
Payments | Paystack
Hosting | Vercel
Analytics | PostHog

One important consideration: make the CBT engine work reliably on low-end Android phones and unstable internet connections. Offline practice and syncing results when connectivity returns could be a major advantage.

7. The MVP I'd build first

Don't try to build everything at once.

Start with:

1. Student registration and login.
2. Examination selection (JAMB, WAEC, NECO).
3. Subject selection.
4. Past questions database.
5. CBT simulation engine.
6. Automatic marking and results.
7. Answer explanations.
8. Student performance dashboard.
9. Subscription and payment system.

Once this works well, add leaderboards, AI tutoring, personalized study plans and school management.

8. Let's define the product before we build it

I think we should approach this as a real startup/product, not just a coding exercise.

There are three important decisions I want to establish.

1. Which platform do you want to build?

Mobile app only (Android/iOS)

Website/web app only

Both mobile and web Both mobile and web

2. Who is your primary audience?

JAMB students first

Students preparing for all exams All students (JAMB, WAEC, NECO)

Schools and individual students

3. How do you want to monetize it?

Completely free initially

Freemium (free + paid premium) Freemium (free + paid premium)

Paid subscription only

Proposed app name

AceMinds

 Let's build this product

My recommendation: build a platform with a strong CBT engine first, launch with JAMB, then expand to WAEC and NECO. The quality and accuracy of your question bank will be one of your biggest competitive advantages.

Let's design and build this CBT platform. Platform: Both mobile and web. Audience: Students preparing for all exams. Business model: Freemium (free + paid premium). Proposed name: AceMinds. Give me the product architecture, MVP roadmap, database schema and development plan.



AceMinds — Product architecture and development blueprint

Product blueprint v1.0

TERAPIA

Prepare smarter. Practice better. Achieve more.

A unified examination preparation platform for Nigerian students.

WebAndroidiOSFreemium

eLearning Africa | Education Finland

educationfinland.fi (https://www.educationfinland.fi/eLearningAfrica2025?utm_source=chatgpt.com)

We're going to approach AceMinds as a real EdTech product that can grow into a major examination preparation platform.

My recommendation is to build one shared platform with three experiences:

1. Student application: Where students practice, take mock examinations and monitor their progress.
2. Administration dashboard: Where your team manages questions, subjects, examinations, subscriptions and students.
3. Teacher/school portal: Where schools can eventually manage students, assign tests and track results.

The most important architectural decision: build the examination engine and question bank as the foundation. Everything else should connect to them.

1. Product architecture

1.1 The overall ecosystem

TERAPIA

Unified examination platform

Mobile app

Android / iOS

Web app

Student portal

Admin portal

Content management

School portal

Future expansion

Shared backend and API

Authentication · Business logic · Permissions · Payments

PostgreSQL

Questions and student data

File storage

Images and documents

Exam engine

Timing and scoring

Analytics

Progress and reporting

1.2 Technology stack

I recommend this stack because it gives us a relatively fast development path without sacrificing scalability.

Layer | Technology | Purpose
Web frontend | Next.js + TypeScript | Student and admin websites
Mobile | React Native + Expo | Android and iOS
UI styling | Tailwind CSS / NativeWind | Consistent design
Backend | Supabase | Backend services
Database | PostgreSQL | Application data
Authentication | Supabase Auth | User accounts
File storage | Supabase Storage | Images and resources
Payments | Paystack | Nigerian payments
Hosting | Vercel | Web application
Analytics | PostHog | Product analytics
Error tracking | Sentry | Error monitoring

Why this combination?

- Next.js gives us a strong web application.
- React Native allows us to share TypeScript types and business logic between web and mobile.
- Supabase gives us authentication, PostgreSQL, storage and server-side functionality.
- Paystack supports the local payment ecosystem.

I would use a modular monolith rather than microservices at the beginning. It is simpler to develop, test and maintain.

1.3 Main application modules

Module | What it does | Priority
Authentication | Registration, login, password recovery | MVP
Student profiles | Personal details and exam preferences | MVP
Exam management | JAMB, WAEC, NECO, etc. | MVP
Question bank | Questions, answers and explanations | MVP
CBT engine | Timed examination interface | MVP
Scoring engine | Automatic marking and results | MVP
Practice engine | Topic and subject practice | MVP
Analytics | Student performance tracking | MVP
Subscription | Free and premium plans | MVP
Notifications | Reminders and announcements | Phase 2
AI tutor | Explanations and learning assistance | Phase 2
School management | Classes, teachers and assignments | Phase 3

2. Student application design

We should have a consistent interface across mobile and web, adapting layouts to screen size.

2.1 Main navigation

Mobile navigation:

- Home
- Practice
- Mock exams
- Performance
- Profile

Web navigation:

- Dashboard
- Examination library
- Practice questions
- CBT simulations
- Past questions
- Performance analytics
- Subscription
- Settings

2.2 Main screens

Acadify Edu – The Education Management System (Student App Only) by BugBuild-Labs

1. Onboarding and authentication

- Create account
- Sign in
- Select examination
- Select subjects
- Set target score

SmartGuru.io – Next-Generation AI-Powered Education App for Schools

2. Student dashboard

- Welcome message
- Continue learning
- Recent performance
- Recommended practice
- Upcoming mock examinations

What Is Assemblr EDU? Get to Know More about It!

3. Subject selection

- Mathematics
- English
- Biology
- Chemistry
- Physics
- Other examination subjects

10 Best JAMB CBT Practice Apps for 2025

4. Examination interface

- Question display
- Answer selection
- Countdown timer
- Question navigation
- Flag for review
- Submit examination

Free Mock Tests for SSC, Banking & Govt Exams | CrackItPath

5. Results and analytics

- Total score
- Correct and incorrect answers
- Subject breakdown
- Explanations
- Areas to improve

2.3 Important examination modes

AceMinds should distinguish between three different learning experiences.

Mode | Behaviour
Practice | Instant feedback and explanations
Timed practice | Countdown with optional feedback after each question
Full mock exam | Realistic examination experience, feedback after submission

For JAMB, the mock configuration should support the applicable examination structure, including the required subjects, question count and duration. These should be configurable rather than permanently hardcoded.

For WAEC and NECO, we should support different examination structures, including objective and theory questions where appropriate.

3. Database architecture

This is one of the most important parts of AceMinds.

We need a database that can support several examination boards without creating separate databases for JAMB, WAEC and NECO.

The structure should be reusable.

3.1 Database relationship diagram

AceMinds database structure

Simplified entity relationship overview

USERS

Profiles · Roles · Subscriptions

EXAM BOARDS

JAMB · WAEC · NECO

SUBJECTS

English · Maths · Biology

TOPICS

Subject-specific learning categories

QUESTION BANK

Questions · Options · Answers · Explanations

EXAM SESSIONS

Attempts and timers

RESPONSES

Student answers

RESULTS AND ANALYTICS

Scores · Subject breakdown · Progress

3.2 Core database tables

Here is the proposed schema.

Table | Important fields | Purpose
profiles | id, full_name, email, avatar | Student profiles
exam_boards | id, name, code | JAMB, WAEC, NECO
exam_types | id, board_id, name | UTME, SSCE, etc.
subjects | id, name, code | Academic subjects
exam_subjects | exam_type_id, subject_id | Available subjects per exam
topics | id, subject_id, parent_id, name | Subject topics
questions | id, topic_id, type, difficulty, year, status | Question bank
question_options | id, question_id, label, content | Answer options
question_assets | id, question_id, file_path | Images and diagrams
mock_templates | id, exam_type_id, title, duration | Mock exam configurations
mock_sections | id, template_id, subject_id | Exam sections
exam_sessions | id, user_id, template_id, status | Student attempts
session_questions | id, session_id, question_id | Questions assigned to an attempt
responses | id, session_question_id, selected_option_id | Student answers
subscriptions | id, user_id, plan_id, status | Premium membership
plans | id, name, price, duration | Subscription plans
payment_transactions | id, user_id, reference, amount, status | Payment history
audit_logs | id, actor_id, action, entity_id | Administrative audit trail

Additional tables can be added for schools, classes, teachers, assignments, announcements and leaderboards.

3.3 Important database relationships

- One examination board has multiple examination types.
- One examination type supports multiple subjects.
- One subject has multiple topics.
- One topic has multiple questions.
- One question has multiple answer options.
- One student can have multiple examination sessions.
- One examination session has multiple questions.
- Each session question can have one submitted response.
- One student can have a subscription and multiple payment transactions.

3.4 Example PostgreSQL schema

This is a starter implementation for the question bank and examination engine, not the complete production migration.

sql


-- Examination boards
create table public.exam_boards (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique not null,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- Examination types
create table public.exam_types (
  id uuid primary key default gen_random_uuid(),
  board_id uuid references public.exam_boards(id),
  name text not null,
  code text unique not null,
  created_at timestamptz default now()
);

-- Subjects
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text unique not null
);

-- Subjects available for each examination
create table public.exam_subjects (
  exam_type_id uuid references public.exam_types(id),
  subject_id uuid references public.subjects(id),
  primary key (exam_type_id, subject_id)
);

-- Topics
create table public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references public.subjects(id),
  parent_id uuid references public.topics(id),
  name text not null
);

-- Question bank
create table public.questions (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references public.topics(id),
  question_text text not null,
  question_type text not null default 'single_choice',
  difficulty text default 'medium',
  exam_year integer,
  explanation text,
  status text not null default 'draft',
  created_at timestamptz default now()
);

-- Answer options
create table public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid references public.questions(id)
    on delete cascade,
  option_label text not null,
  option_text text not null,
  is_correct boolean not null default false
);

-- Student profiles
create table public.profiles (
  id uuid primary key references auth.users(id)
    on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz default now()
);

-- Mock examination templates
create table public.mock_templates (
  id uuid primary key default gen_random_uuid(),
  exam_type_id uuid references public.exam_types(id),
  title text not null,
  duration_seconds integer not null,
  is_active boolean default false
);

-- Student examination sessions
create table public.exam_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  template_id uuid references public.mock_templates(id),
  status text not null default 'in_progress',
  started_at timestamptz default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  total_score numeric,
  created_at timestamptz default now()
);

-- Questions assigned to an examination session
create table public.session_questions (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references public.exam_sessions(id)
    on delete cascade,
  question_id uuid references public.questions(id),
  question_order integer not null,
  unique(session_id, question_order)
);

-- Student responses
create table public.responses (
  id uuid primary key default gen_random_uuid(),
  session_question_id uuid unique
    references public.session_questions(id),
  selected_option_id uuid references public.question_options(id),
  is_correct boolean,
  answered_at timestamptz default now()
);


Database rules we must not compromise on

1. Use Supabase Row Level Security (RLS) on student data.
2. Students must only access their own examination sessions and responses.
3. Students must not be able to retrieve correct answers during an active examination.
4. Answer submission and scoring should happen through trusted server-side functions.
5. Payment confirmation must be verified server-side with Paystack.
6. Question deletion and changes must not corrupt historical examination results.

One particularly important detail: don't rely on a frontend countdown timer to determine whether an exam has expired. Store the server-generated expires_at value and validate every submission against it.

For historical accuracy, snapshot the question content and option ordering assigned to each examination attempt, or use immutable published question versions. This prevents an administrator editing a question from changing an old student's result.

4. The CBT engine: AceMinds's most important feature

I would treat this as its own independent module.

It should be designed to support different examination formats rather than assuming all examinations work like JAMB.

4.1 How an examination works

1. Student selects an examination
   JAMB, WAEC, NECO or another supported exam.
2. Student selects an examination configuration
   Subject, duration, number of questions and mode.
3. Backend creates an examination session
   Questions are assigned and the server calculates the deadline.
4. Student starts answering
   Answers are saved progressively, not only when the student submits.
5. Student submits examination
   The server validates the session and calculates the result.
6. Results are generated
   Score, subject breakdown, corrections and recommendations.

4.2 Features required in the exam engine

- Save answers automatically.
- Restore an interrupted examination.
- Maintain a reliable countdown.
- Flag questions for review.
- Track answered and unanswered questions.
- Support images, mathematical notation and diagrams.
- Support single-choice and multiple-choice question types.
- Support written/theory answers for appropriate exams.
- Automatically submit expired sessions.
- Generate results and performance analytics.

For offline functionality, we can cache approved practice questions locally and synchronize answers later. Full mock exams need a clear offline policy because local storage cannot completely protect confidential answer keys.

4.3 Content management system

We also need an admin question management interface.

Campus Drive Application - Campus Hiring, Online Assessment & Role-based...

softication.com (https://www.softication.com/campus-drive?utm_source=chatgpt.com)

The admin should be able to:

- Create examination boards and subjects.
- Create and organize topics.
- Add questions individually.
- Bulk import questions using CSV or spreadsheets.
- Add images and mathematical expressions.
- Add four or more options where the question format requires them.
- Set correct answers and explanations.
- Review and approve questions.
- Publish or archive questions.
- Identify duplicate questions.
- Track question corrections.

I strongly recommend a question approval workflow:

Draft → Review → Approved → Published → Archived

A question should never become publicly available simply because someone uploaded it.

5. Freemium business model

AceMinds should make the free experience genuinely useful, while premium removes meaningful limitations.

Here is a proposed starting structure.

Feature | Free | Premium
Student registration | Yes | Yes
Practice questions | Limited daily allowance | Higher/unlimited allowance
Subject practice | Yes | Yes
Explanations | Basic access | Full access
Full mock examinations | Limited | Expanded access
Performance analytics | Basic | Detailed
Study recommendations | Basic | Personalized
Offline question access | Limited | Expanded
Advertisements | Optional monetization | Ad-free

Potential subscription experiments:

- Monthly: ₦1,500
- Quarterly: ₦3,500
- Annually: ₦10,000

These are initial pricing hypotheses. We should validate willingness to pay with actual students before settling on them.

Important: Keep entitlements on the backend. A premium subscription should not simply be a frontend boolean that anyone can manipulate.

6. MVP development roadmap

I would plan for a 12-week MVP with a small, focused development team. This assumes product design, content preparation and development happen partly in parallel.

12-week launch roadmap

Proposed schedule · Subject to team size and content readiness

1. Weeks 1–2: Product foundation
   Planning and design- Finalize product requirements.
   - Design branding and UI.
   - Define database architecture.
   - Configure Supabase.
   - Create web and mobile project foundations.
   Deliverable: Working project foundations and approved designs.
2. Weeks 3–4: Authentication and student experience
   - Registration and login.
   - Student profiles.
   - Onboarding.
   - Examination selection.
   - Subject and topic navigation.
   - Student dashboard.
   Deliverable: Students can register and navigate the platform.
3. Weeks 5–6: Question bank and administration
   - Question database.
   - Admin dashboard.
   - Question creation and editing.
   - CSV import.
   - Topic management.
   - Review and publishing workflow.
   Deliverable: Admins can manage examination content.
4. Weeks 7–8: CBT engine
   - Timed examination interface.
   - Question navigation.
   - Autosave.
   - Session restoration.
   - Submission and scoring.
   - Results page.
   Deliverable: Complete working CBT experience.
5. Weeks 9–10: Premium and analytics
   - Paystack integration.
   - Subscription management.
   - Free and premium restrictions.
   - Student performance analytics.
   - Practice history.
   Deliverable: Monetization and learning analytics.
6. Weeks 11–12: Testing and launch
   - Mobile testing.
   - Web testing.
   - Payment testing.
   - Security and permissions review.
   - Content quality assurance.
   - Closed beta.
   - Production deployment.
   Deliverable: Public MVP launch.

6.1 What we should NOT build in the first version

Avoid spending the first three months on:

- AI chatbot.
- Social networking.
- Student-to-student messaging.
- Complex gamification.
- School administration.
- Live classes.
- Affiliate systems.

These can become valuable later, but they are not necessary to validate the core product.

7. Development team and responsibilities

You don't need a large team to get AceMinds started.

For a serious MVP, this is the team I'd recommend:

Role | Responsibility
Product lead | Product decisions and requirements
UI/UX designer | App and website designs
Frontend developer | Next.js web application
Mobile developer | React Native application
Backend developer | Supabase, database and API
Content manager | Questions and examination content
QA tester | Testing and quality assurance

Some roles can be combined. For example, one experienced full-stack developer can handle the web frontend and backend initially.

The content manager is particularly important. A CBT platform is only as good as the accuracy of its question bank.

8. Project folder structure

I recommend a monorepo so the web and mobile applications can share types, validation rules and business logic.

text


terapia/
│
├── apps/
│   ├── web/
│   │   ├── app/
│   │   │   ├── (auth)/
│   │   │   ├── dashboard/
│   │   │   ├── practice/
│   │   │   ├── examinations/
│   │   │   ├── results/
│   │   │   └── admin/
│   │   ├── components/
│   │   └── lib/
│   │
│   └── mobile/
│       ├── app/
│       │   ├── (auth)/
│       │   ├── dashboard/
│       │   ├── practice/
│       │   ├── examinations/
│       │   └── profile/
│       ├── components/
│       └── lib/
│
├── packages/
│   ├── database/
│   ├── types/
│   ├── validation/
│   ├── exam-engine/
│   ├── api-client/
│   └── ui/
│
├── supabase/
│   ├── migrations/
│   ├── functions/
│   └── seed/
│
├── docs/
│   ├── requirements/
│   ├── architecture/
│   └── api/
│
├── package.json
└── README.md


This gives us a clean separation between presentation, business logic and database functionality.

9. Security, quality and content considerations

Before launching, there are several things I would insist on.

Security

- Enable RLS across all private student data.
- Keep Supabase service-role credentials off client applications.
- Verify Paystack payment webhooks.
- Prevent students from manipulating their scores.
- Restrict admin access through server-side role checks.
- Rate-limit sensitive endpoints.
- Keep an audit trail of administrative changes.

Examination integrity

- Never expose answer keys during a live mock exam.
- Use server-controlled examination deadlines.
- Make answer saving resilient to network interruptions.
- Prevent duplicate submissions.
- Preserve historical question versions.
- Test automatic submission thoroughly.

Content quality and intellectual property

We should establish a verified content sourcing process.

- Use examination materials that we have permission to distribute.
- Don't assume publicly available past questions are automatically free to republish.
- Review answer keys and explanations.
- Keep source and licensing information for each question.
- Have qualified subject reviewers approve content.

For the brand, we should also check the AceMinds name and relevant trademarks before commercial launch.

10. How we measure success

The MVP should be judged by student learning and retention, not simply downloads.

Here are the initial product metrics I'd track:

Metric | What it tells us
Registration completion | Onboarding quality
First practice completion | Activation
Questions answered per student | Engagement
Weekly active students | Retention
Mock exams completed | Core product usage
Score improvement | Learning effectiveness
Free-to-premium conversion | Monetization
Subscription renewal | Customer satisfaction

One particularly valuable feature would be a student's score improvement over repeated mock exams. That gives students a tangible reason to keep using AceMinds.

11. Our recommended launch strategy

I would launch in stages.

JAMB UTME Mock Exams & Practice Tests – Nigeria

Stage 1 — JAMB launch

Start with JAMB UTME, its subject combinations, question bank, practice and realistic mock examinations.

Secondary — Aves International Academy

Stage 2 — WAEC and NECO

Expand the question bank, introduce additional question formats and support different examination structures.

Qualificant — Real Exam Practice for NCEE & CAT4

Stage 3 — Schools and institutions

Introduce teacher accounts, student groups, assignments, school subscriptions and institutional analytics.

How Dynamic User Profiling Personalizes Learning

Stage 4 — AI-powered learning

Add an AI tutor, personalized revision plans, intelligent recommendations and performance-based learning.

12. Let's start building AceMinds

We now have the product blueprint. The next step is turning it into an actual working application.

I suggest we build in this order:

AceMinds development checklist

Ready to start

0 of 11 completed

0%

[ ]Finalize product requirements and feature specifications

[ ]Create AceMinds brand identity and design system

[ ]Design responsive student dashboard

[ ]Design CBT examination interface

[ ]Set up Next.js and React Native projects

[ ]Create Supabase database and migrations

[ ]Build authentication and student profiles

[ ]Build question bank and admin portal

[ ]Develop CBT engine and scoring

[ ]Integrate Paystack subscriptions

[ ]Test and deploy MVP

First development decision

Before we write the actual code, I need to establish how you intend to develop AceMinds.

1. How do you want to build it?

AI-assisted development AI-assisted development (ChatGPT helps write the code)

Traditional development with a development team

No-code/low-code tools

Hybrid (AI + traditional coding)

2. What's your coding experience?

Beginner, no coding experience

I can code, but I want guidance I can code, but want guidance

Experienced developer

3. What's your preferred launch strategy?

Start with JAMB, then expand Start with JAMB, then expand

Launch all three together

 Start building AceMinds

My preferred starting point: establish the brand identity, design the student dashboard and CBT interface, set up the shared project architecture, and then implement authentication and the database.

We should build AceMinds as a product that can serve hundreds of thousands of students eventually, while keeping the first release small enough to launch, test and improve quickly.


# The Complete CBT App Planning Blueprint

Planning a Cognitive Behavioural Therapy (CBT) app is much bigger than deciding what screens to build, what features to include, or what the interface should look like.

You need to plan the app as a mental health intervention, a digital product, a software system, a business, a user experience, and a potentially regulated health service.

A properly planned CBT app should answer questions such as:

- Who exactly is this app designed to help?
- Which psychological problems will it address?
- Which CBT techniques will it use?
- How will users progress through therapy?
- How will it respond when someone is distressed or at risk?
- How will you ensure that the psychological content is evidence-based?
- What will the user experience look like?
- How will the app store and protect sensitive information?
- How will you make money?
- How will you measure whether it actually helps people?
- How will you maintain, improve, and scale it?

Below is a comprehensive planning framework. Think of it as a master checklist for everything you should consider before development begins.

It covers the product from conception to launch, growth, clinical governance, and long-term sustainability.

PART 1 — PRODUCT FOUNDATION AND VISION

This is where you establish exactly what you are building and why.

1. Product identity

Define the fundamental identity of the app.

- App name.
- Brand name.
- Tagline.
- Product description.
- Mission statement.
- Vision statement.
- Core philosophy.
- Primary purpose.
- Long-term ambition.
- Brand personality.
- Brand values.
- Unique selling proposition (USP).
- What makes it different from existing CBT apps?
- What should users associate with the app?
- What should users feel when interacting with it?
- What should the app never become?

2. Problem definition

Identify the actual problems the app intends to solve.

Consider:

- Anxiety.
- Depression.
- Chronic stress.
- Negative thinking patterns.
- Low self-esteem.
- Low self-confidence.
- Overthinking.
- Catastrophising.
- Social anxiety.
- Panic symptoms.
- Procrastination.
- Avoidance behaviours.
- Emotional dysregulation.
- Anger management.
- Perfectionism.
- Fear of failure.
- Unhelpful habits.
- Sleep difficulties.
- Relationship-related thinking patterns.
- Work-related stress.
- Academic pressure.
- Difficulty managing uncertainty.

For each problem, establish:

- What does the problem look like?
- What causes or maintains it?
- How does it affect daily life?
- What thinking patterns are involved?
- What behaviours maintain it?
- What CBT interventions are appropriate?
- What outcomes would indicate improvement?
- What problems are outside your app's scope?

Important: Do not assume one CBT programme can appropriately treat every mental health condition. Define your intended clinical scope and exclusions.

3. Product objectives

Set measurable objectives.

Examples:

- Help users identify automatic negative thoughts.
- Help users recognise cognitive distortions.
- Teach users to challenge unhelpful thoughts.
- Improve emotional awareness.
- Encourage behavioural activation.
- Reduce avoidance through appropriately designed exposure exercises.
- Help users build healthier behavioural patterns.
- Improve problem-solving skills.
- Teach coping and relapse-prevention strategies.
- Help users develop independent CBT skills.

4. Product philosophy

Decide what kind of CBT experience you want to create.

Questions:

- Is it a self-guided CBT app?
- Is it a structured digital therapy programme?
- Is it an AI-assisted CBT companion?
- Is it a CBT learning and practice platform?
- Is it a therapist-supported application?
- Is it a hybrid mental wellness and CBT platform?
- Is it a daily CBT practice tool?
- Is it designed around courses, exercises, or personalised pathways?

Also decide:

- How structured should the experience be?
- How much freedom should users have?
- Should the app teach before asking users to practise?
- Should users progress at their own pace?
- Should the app recommend activities?
- Should the app adapt to user progress?
- Should it encourage professional support?

PART 2 — TARGET AUDIENCE AND USER RESEARCH

5. Target audience definition

Define exactly who you are building for.

Potential audience categories:

- Teenagers, subject to appropriate safeguarding requirements.
- University students.
- Young adults.
- Working professionals.
- Entrepreneurs.
- Parents.
- Adults experiencing everyday stress.
- People experiencing mild to moderate anxiety or depression.
- People already receiving professional therapy.
- People interested in psychological self-improvement.
- People who cannot easily access traditional therapy.

For each group, understand:

- Age range.
- Location.
- Language.
- Education level.
- Digital literacy.
- Financial capacity.
- Cultural background.
- Common stressors.
- Mental health literacy.
- Technology preferences.
- Accessibility needs.
- Barriers to accessing therapy.
- Reasons they might download the app.
- Reasons they might stop using it.

6. User personas

Create realistic user personas.

For each persona, document:

- Name (fictional).
- Age.
- Occupation.
- Lifestyle.
- Goals.
- Psychological challenges.
- Frustrations.
- Motivations.
- Technology habits.
- Preferred communication style.
- Barriers to engagement.
- Desired outcomes.
- What would make them trust the app?
- What would make them abandon it?

Create different personas for different levels of CBT experience.

7. User needs and pain points

Identify what users actually need.

Examples:

- They don't understand why they think negatively.
- They don't know how to challenge negative thoughts.
- They don't know which CBT exercise to use.
- They struggle to maintain consistency.
- They feel overwhelmed by complicated psychological explanations.
- They need a private place to reflect.
- They need exercises that fit into busy schedules.
- They need progress they can understand.
- They need culturally relevant examples.
- They need support when an exercise becomes emotionally difficult.

8. User research

Plan how you will validate your assumptions.

- User interviews.
- Surveys.
- Focus groups.
- Competitor reviews.
- Usability testing.
- Prototype testing.
- User journey interviews.
- Mental health professional interviews.
- Clinical expert consultations.
- Accessibility testing.
- Cultural research.

Do not rely exclusively on assumptions about what people experiencing anxiety or depression want.

PART 3 — CLINICAL AND PSYCHOLOGICAL FOUNDATION

<badge color="success">Critical planning area</badge>

This is arguably the most important part of a CBT application.

The app must be psychologically credible, safe, and appropriately designed.

9. CBT framework selection

Determine which CBT approaches will inform your application.

<box gap={3}> <row align=start gap={3}> <AsyncImage query="cognitive behavioral therapy thought record worksheet notebook" aspectRatio="1:1" maxWidth="104px"/> <box flex="1" gap={1}> **Traditional Cognitive Behavioural Therapy**

  Automatic thoughts, cognitive distortions, cognitive restructuring, behavioural experiments and thought records.
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="behavioural activation activity scheduling journal" aspectRatio="1:1" maxWidth="104px"/> <box flex="1" gap={1}> **Behavioural Activation**

  Activity scheduling, identifying avoidance, rewarding activities and increasing meaningful engagement.
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="mindfulness meditation journal calm breathing" aspectRatio="1:1" maxWidth="104px"/> <box flex="1" gap={1}> **Mindfulness-informed CBT**

  Awareness of thoughts, emotions, attention and responses without automatically reacting.
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="acceptance commitment therapy values worksheet journal" aspectRatio="1:1" maxWidth="104px"/> <box flex="1" gap={1}> **ACT-informed techniques**

  Psychological flexibility, acceptance, cognitive defusion and values-based action.
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="dialectical behavior therapy emotion regulation workbook" aspectRatio="1:1" maxWidth="104px"/> <box flex="1" gap={1}> **DBT-informed skills**

  Emotional regulation, distress tolerance, mindfulness and interpersonal effectiveness.
</box>


</row> </box>

These approaches are not interchangeable. Decide which are central to your product and which are supplementary.

10. CBT concepts and educational curriculum

Build a complete educational library.

Topics to consider:

CBT fundamentals

- What is CBT?
- How thoughts, emotions and behaviours interact.
- The cognitive model.
- The CBT triangle.
- The ABC model.
- Automatic thoughts.
- Core beliefs.
- Intermediate beliefs.
- Thinking patterns.
- Behavioural patterns.
- The relationship between thoughts and feelings.

Cognitive distortions

- All-or-nothing thinking.
- Catastrophising.
- Overgeneralisation.
- Mental filtering.
- Discounting the positive.
- Mind reading.
- Fortune telling.
- Emotional reasoning.
- Labelling.
- Personalisation.
- Should statements.
- Magnification and minimisation.

Cognitive restructuring

- Identifying thoughts.
- Examining evidence.
- Identifying alternative explanations.
- Developing balanced thoughts.
- Testing beliefs.
- Recognising thinking traps.
- Building more flexible interpretations.

Behavioural CBT

- Behavioural activation.
- Activity scheduling.
- Graded tasks.
- Problem-solving.
- Habit development.
- Avoidance cycles.
- Behavioural experiments.
- Exposure principles, where clinically appropriate.

Emotional awareness

- Identifying emotions.
- Naming feelings.
- Emotional intensity.
- Emotional triggers.
- Physical sensations.
- Emotional responses.
- Emotional regulation.

Long-term skills

- Coping strategies.
- Relapse prevention.
- Recognising warning signs.
- Maintaining progress.
- Independent CBT practice.

11. CBT intervention library

Plan every exercise that users can actually perform.

Exercise | Purpose
Thought record | Examine automatic thoughts
CBT triangle | Connect thoughts, feelings and behaviours
ABC worksheet | Understand activating events and beliefs
Cognitive distortion identifier | Recognise thinking traps
Evidence examination | Evaluate thoughts
Balanced thought builder | Develop alternative interpretations
Behavioural activation planner | Schedule meaningful activities
Activity monitoring | Observe mood and behaviour patterns
Problem-solving worksheet | Break down difficult problems
Worry postponement | Manage repetitive worry
Graded task planner | Approach manageable challenges
Self-compassion exercise | Reduce harsh self-judgment
Relapse prevention plan | Maintain progress

For every exercise, define:

- Exercise name.
- Psychological objective.
- Target audience.
- Relevant CBT principle.
- When to recommend it.
- When not to recommend it.
- Instructions.
- Estimated duration.
- Required inputs.
- Example scenario.
- Expected output.
- Reflection questions.
- Completion criteria.
- Follow-up activity.
- Safety considerations.
- Clinical reviewer.

12. Clinical content governance

Plan who is responsible for the psychological quality of the app.

- Clinical psychologist.
- CBT therapist.
- Psychiatrist, where relevant.
- Clinical content writer.
- Mental health researcher.
- Clinical safety reviewer.
- Cultural adaptation reviewer.

Establish:

- Clinical content approval process.
- Evidence standards.
- Source bibliography.
- Intervention review schedule.
- Content version control.
- Clinical limitations.
- Contraindications and exclusions.
- Escalation procedures.
- Incident review process.
- Clinical advisory board.

Do not let an AI model independently invent therapeutic interventions and present them as clinically validated.

PART 4 — USER JOURNEY AND THERAPEUTIC EXPERIENCE

You need to design the complete experience from the moment someone discovers the app to the point where they can independently use CBT skills.

13. User journey mapping

Map the entire user journey.

<box border radius="lg" padding={3} gap={2}> <list connector="solid" marker="number" gap={3}> <list-item> **Discovery**

  User discovers the app through an advert, recommendation, search, social media or professional referral.
</list-item>
<list-item>
  **First impression**

  User visits the landing page, understands the app's purpose and evaluates whether they trust it.
</list-item>
<list-item>
  **Registration**

  User creates an account or explores available features without registering.
</list-item>
<list-item>
  **Onboarding**

  User learns what the app does, its limitations and how their data is handled.
</list-item>
<list-item>
  **Initial assessment**

  User completes appropriate questions about their needs, goals and preferences.
</list-item>
<list-item>
  **Personalisation**

  The app recommends a suitable learning pathway or starting point.
</list-item>
<list-item>
  **Learning**

  User reads or watches CBT educational material.
</list-item>
<list-item>
  **Practice**

  User completes interactive CBT exercises.
</list-item>
<list-item>
  **Reflection**

  User reviews their experiences, insights and progress.
</list-item>
<list-item>
  **Continued development**

  User develops skills through regular practice and progressively more advanced material.
</list-item>
<list-item>
  **Maintenance**

  User learns how to apply CBT independently and manage setbacks.
</list-item>
<list-item>
  **Re-engagement**

  User can return to exercises, revisit lessons and refresh their skills.
</list-item>


</list> </box>

14. Onboarding design

Determine everything a new user should encounter.

- Welcome screen.
- Introduction to the app.
- Explanation of CBT.
- What the app can and cannot do.
- Mental health disclaimer.
- Privacy explanation.
- Consent collection.
- Age confirmation.
- Account creation.
- Login options.
- Personal goals.
- Initial preferences.
- Preferred language.
- Preferred learning style.
- Accessibility preferences.
- Notification preferences.
- Optional baseline assessment.
- Initial personalised recommendations.
- First exercise.
- Tutorial or guided walkthrough.

Decide which onboarding questions are essential and which can be asked later. Avoid making people answer an overwhelming number of questions before they can use the app.

15. Personalisation system

Decide how the experience adapts to different users.

Potential personalisation dimensions:

- User's stated goals.
- Preferred topics.
- Current learning level.
- Previous exercises.
- Exercise completion.
- Self-reported usefulness.
- Learning preferences.
- Available time.
- Preferred reminders.
- Accessibility needs.
- Language.
- User-selected areas of focus.

Define whether recommendations are:

- Manually selected.
- Rule-based.
- Based on user preferences.
- Based on progress.
- AI-assisted.
- Therapist-assisted.

The user should understand why an activity is recommended and should be able to reject or change recommendations.

16. User progression and learning structure

Design the progression model.

Possible structure:

<box border radius="lg" padding={3} gap={3}> <box gap={1}> <badge color="success">Level 1</badge> **Understanding yourself**

Learn about thoughts, feelings, behaviours and the CBT model.


</box> <divider color="subtle"/> <box gap={1}> <badge color="info">Level 2</badge> **Recognising patterns**

Identify automatic thoughts, triggers and cognitive distortions.


</box> <divider color="subtle"/> <box gap={1}> <badge color="discovery">Level 3</badge> **Changing perspectives**

Practise examining evidence and creating balanced thoughts.


</box> <divider color="subtle"/> <box gap={1}> <badge color="warning">Level 4</badge> **Changing behaviours**

Practise behavioural activation, problem-solving and appropriate behavioural experiments.


</box> <divider color="subtle"/> <box gap={1}> <badge color="success">Level 5</badge> **Building independence**

Apply CBT techniques independently and prepare for setbacks.


</box> </box>

Consider:

- Beginner, intermediate and advanced content.
- Learning prerequisites.
- Optional lessons.
- Sequential lessons.
- Flexible progression.
- Skill mastery.
- Progress checkpoints.
- Revision exercises.
- Personal learning plans.
- Course completion.
- Repeatable exercises.

Do not equate completing lessons with achieving psychological improvement.

17. Therapeutic pathways

You may organise the app into dedicated pathways.

For example:

- Understanding anxiety.
- Managing repetitive worry.
- Working with negative thoughts.
- Building self-confidence.
- Managing stress.
- Overcoming procrastination.
- Understanding low mood.
- Managing perfectionism.
- Developing emotional awareness.
- Improving sleep-related habits.
- Building resilience.
- Maintaining progress.

For each pathway, define:

1. Intended users.
2. Intended outcomes.
3. Clinical rationale.
4. Learning modules.
5. Exercises.
6. Suggested schedule.
7. Progress indicators.
8. Completion criteria.
9. Exclusion criteria.
10. Professional support recommendations.

PART 5 — APP FEATURES AND FUNCTIONALITY

This is your complete feature-planning inventory.

Not everything needs to be built in the first version. The goal is to identify everything the product could reasonably require.

18. Account and authentication features

- Email registration.
- Password authentication.
- Google sign-in.
- Apple sign-in.
- Phone number authentication.
- Email verification.
- Password recovery.
- Two-factor authentication.
- Session management.
- Logout.
- Account deletion.
- Account export.
- Privacy settings.
- Consent management.
- Guest access.
- Subscription-linked accounts.

19. Home dashboard

<AsyncImage query="mental wellness mobile app dashboard UI calm minimal design mood check in progress cards" aspectRatio="16:9" width="100%"/>

Plan what the user sees immediately after opening the app.

Potential dashboard elements:

- Personalised greeting.
- Today's suggested activity.
- Continue learning.
- Current learning pathway.
- Daily check-in.
- Mood reflection.
- Exercise shortcuts.
- Progress overview.
- Recent activity.
- Saved exercises.
- Journal shortcut.
- Learning reminders.
- Encouragement or educational insight.
- Upcoming appointments, if supported.
- Emergency support access.
- Navigation menu.

Decide what is most important and what should not compete for attention.

20. Mood tracking

<AsyncImage query="mood tracking mobile app interface emotional check in mood scale design" aspectRatio="16:9" width="100%"/>

Possible functionality:

- Daily mood check-in.
- Multiple check-ins per day.
- Mood selection.
- Mood intensity.
- Emotion labels.
- Optional notes.
- Situational context.
- Trigger identification.
- Physical sensations.
- Activity association.
- Mood history.
- Mood calendar.
- Weekly summaries.
- Monthly summaries.
- Trend visualisation.
- User-defined mood labels.

Decide:

- How mood is measured.
- Whether users can skip check-ins.
- Whether mood data is stored indefinitely.
- How trends are calculated.
- Whether correlations are presented.
- How to avoid implying that a mood chart proves a clinical diagnosis.

21. Digital CBT journal

<AsyncImage query="digital therapy journal mobile app interface writing reflection minimal notebook UI" aspectRatio="16:9" width="100%"/>

Potential functionality:

- Free-writing journal.
- Guided journaling.
- Thought records.
- Emotion journal.
- Gratitude reflections.
- Daily reflections.
- Event logging.
- Trigger tracking.
- Behaviour tracking.
- Private notes.
- Search.
- Tags.
- Favourites.
- Editing.
- Deleting entries.
- Exporting entries.
- Optional journal reminders.
- Journal templates.

Think carefully about whether journaling data should be accessible to AI, therapists or administrators. The default should be restrictive.

22. Interactive thought records

This deserves its own feature because it is central to many CBT experiences.

An example flow:

1. What happened?
2. What were you thinking?
3. What emotions did you experience?
4. How intense were those emotions?
5. What evidence supports your thought?
6. What evidence might challenge it?
7. Is there another possible explanation?
8. What would you say to someone else in this situation?
9. What is a more balanced thought?
10. How do you feel now?

Additional functionality:

- Save drafts.
- Revisit previous records.
- Compare initial and final emotion ratings.
- Identify recurring patterns.
- Generate personal summaries.
- Connect records to lessons.
- Export records.

Avoid forcing users to reach a positive conclusion. The aim is balanced thinking, not artificial positivity.

23. CBT learning modules

Features to consider:

- Text lessons.
- Illustrated explanations.
- Interactive diagrams.
- Animated explanations.
- Short videos.
- Audio lessons.
- Quizzes.
- Knowledge checks.
- Scenario-based learning.
- Case studies.
- Examples.
- Flashcards.
- Downloadable worksheets.
- Lesson bookmarking.
- Lesson notes.
- Completion tracking.
- Learning history.
- Searchable educational library.

24. Guided exercises

Each exercise should have a reusable interface system.

Possible capabilities:

- Step-by-step instructions.
- Progress indicators.
- Input fields.
- Multiple-choice selections.
- Rating scales.
- Free-text responses.
- Examples.
- Hints.
- Save and continue later.
- Pause.
- Skip optional steps.
- Completion summary.
- Personal reflections.
- Suggested next steps.

25. Habit and activity planning

Potential features:

- Daily activity planner.
- Weekly activity planner.
- Goal setting.
- Small-step breakdown.
- Behavioural activation schedule.
- Habit tracker.
- Reminder scheduling.
- Completion tracking.
- Activity reflections.
- Rewarding activities.
- Values-based activities.
- Calendar integration, if appropriate.

26. AI-assisted features

<AsyncImage query="AI mental health chatbot mobile application conversation interface clean minimal UI" aspectRatio="16:9" width="100%"/>

An AI feature could make the app more interactive, but it also introduces substantial clinical and technical responsibilities.

Potential uses:

- Explaining CBT concepts.
- Guiding users through structured thought records.
- Explaining cognitive distortions.
- Helping users organise reflections.
- Providing educational examples.
- Suggesting approved exercises.
- Summarising completed exercises.
- Answering questions about app content.
- Helping users navigate the app.
- Recommending relevant lessons.
- Rephrasing educational material.
- Supporting multilingual interactions.

Important design decisions:

- What is the AI allowed to do?
- What is it prohibited from doing?
- Can it give personalised psychological recommendations?
- Can it discuss medication?
- Can it interpret symptoms?
- Can it diagnose?
- Can it handle crisis conversations?
- Can it access journal entries?
- Can it remember previous conversations?
- Can users delete AI conversation history?
- Can users disable AI completely?
- When should it direct users to a qualified professional?

My recommendation: Position the AI as a CBT learning and exercise assistant, not an AI therapist or replacement for professional care.

Create a strict approved-content knowledge base, structured conversation flows, safety checks and human-reviewed response policies. The AI must not be the sole crisis detection or intervention mechanism.

27. Notifications and reminders

- Daily check-in reminders.
- Exercise reminders.
- Learning reminders.
- Habit reminders.
- Weekly progress summaries.
- Inactivity reminders.
- Course continuation reminders.
- Personalised notification schedules.
- Quiet hours.
- Notification frequency controls.
- Notification opt-out.
- Email notifications.
- Push notifications.
- Optional SMS notifications.

Avoid guilt-based reminders such as telling someone they have failed because they missed a day.

28. Progress tracking

Potential features:

- Completed lessons.
- Completed exercises.
- Learning streaks.
- Skills practised.
- Goals completed.
- Mood history.
- User-reported changes.
- Personal reflections.
- Weekly progress reports.
- Monthly progress reports.
- Personal milestones.
- Progress comparisons over time.

Distinguish between engagement metrics and actual therapeutic outcomes.

29. Search and discovery

- Search lessons.
- Search exercises.
- Search CBT concepts.
- Browse categories.
- Browse pathways.
- Browse by difficulty.
- Browse by duration.
- Browse by topic.
- Recommended content.
- Recently viewed.
- Favourites.
- Recently completed.

30. Additional features to consider

- Audio library.
- Guided relaxation.
- Breathing exercises.
- Grounding exercises.
- Sleep education.
- Personal coping plan.
- Personal triggers list.
- Personal strengths library.
- Saved insights.
- Offline lesson access.
- Multi-device synchronisation.
- Calendar integration.
- Accessibility settings.
- Anonymous feedback.
- Support centre.
- Help centre.
- Professional referral directory.
- Therapist dashboard.
- Therapist-client sharing with explicit consent.
- Group programmes, if clinically and operationally appropriate.
- Family or caregiver support, with appropriate privacy boundaries.

PART 6 — SAFETY, ETHICS AND CLINICAL RISK

<badge color="danger">Must be designed before launch</badge>

A mental health application needs safety planning from the beginning, not after users start reporting problems.

31. Clinical safety boundaries

Define:

- Intended population.
- Conditions addressed.
- Conditions excluded.
- Intended use.
- Contraindications.
- Situations requiring professional assessment.
- Situations requiring emergency assistance.
- Limits of self-guided interventions.
- Limits of AI assistance.
- Referral pathways.

32. Crisis and self-harm support

Plan how the app responds when a user expresses:

- Suicidal thoughts.
- Self-harm intentions.
- Immediate danger.
- Abuse.
- Severe psychological distress.
- Inability to keep themselves safe.
- A mental health emergency.

You need:

- A clear crisis-support entry point.
- Region-appropriate emergency resources.
- Clear instructions to seek immediate human help.
- Appropriate crisis response messaging.
- A safe process for disengaging from unsuitable exercises.
- Human escalation where the service actually has trained staff available.
- Clear explanation of whether the app is monitored.
- A plan for responding to reported safety incidents.

Do not promise real-time monitoring or emergency intervention unless you can genuinely provide it.

33. Exercise safety

For each therapeutic activity, consider:

- Could this exercise increase distress?
- Could it trigger traumatic memories?
- Could it encourage unsafe behaviour?
- Could the user misunderstand the instructions?
- Is the exercise appropriate for self-guided use?
- Should it require therapist supervision?
- Can users stop at any point?
- What should the app display if the user becomes overwhelmed?

Exposure-based exercises, in particular, need careful clinical design and should not be generated casually by AI.

34. Ethical considerations

- Informed consent.
- User autonomy.
- Non-discrimination.
- Non-stigmatising language.
- Respect for cultural differences.
- Transparency.
- Avoiding psychological manipulation.
- Avoiding emotional dependency on AI.
- Avoiding shame-based engagement.
- Respecting user boundaries.
- Avoiding exaggerated treatment claims.
- Avoiding guaranteed outcomes.
- Clear distinction between education and treatment.
- Responsible use of psychological assessments.

35. Vulnerable user protection

Consider separate requirements for:

- Minors.
- Users in crisis.
- Users with severe symptoms.
- Users with disabilities.
- Users with limited digital literacy.
- Users with limited internet access.
- Users who share devices.
- Users experiencing domestic abuse or coercive monitoring.

For minors, you need a specific safeguarding, consent, age-appropriate design and data protection strategy. Do not simply reuse an adult onboarding process.

PART 7 — CONTENT AND KNOWLEDGE MANAGEMENT

36. Content architecture

Build a central content management system.

Your content library might have these categories:

Category | Examples
Courses | Anxiety, thinking patterns, emotional awareness
Lessons | Cognitive distortions, automatic thoughts
Exercises | Thought records, behavioural activation
Worksheets | ABC model, problem-solving
Audio | Guided learning and relaxation
Videos | CBT explanations
Quizzes | Knowledge checks
Scenarios | Everyday psychological situations
Resources | Professional support, educational references
Assessments | Approved screening and outcome measures

37. Content production process

Plan the complete workflow:

1. Identify a user learning need.
2. Identify the relevant CBT principle.
3. Research reliable evidence.
4. Write the content.
5. Review the psychological accuracy.
6. Review the language and readability.
7. Review cultural appropriateness.
8. Test with users.
9. Approve for publication.
10. Publish.
11. Monitor feedback.
12. Update when necessary.

38. Content management system

Decide whether you need an internal admin CMS.

It should potentially support:

- Create content.
- Edit content.
- Delete content.
- Draft content.
- Schedule publishing.
- Publish content.
- Unpublish content.
- Organise categories.
- Assign tags.
- Manage courses.
- Manage lessons.
- Manage exercises.
- Upload media.
- Manage translations.
- Version history.
- Clinical approval.
- Content analytics.
- Search.
- User feedback review.

39. Content quality standards

Establish rules for:

- Reading level.
- Sentence length.
- Tone of voice.
- Psychological terminology.
- Use of examples.
- Inclusivity.
- Cultural relevance.
- Accuracy.
- Evidence references.
- Accessibility.
- Translation quality.
- Content review frequency.

PART 8 — UI/UX AND VISUAL DESIGN

40. Design philosophy

Decide what the application should look and feel like.

Consider:

- Calm.
- Welcoming.
- Reassuring.
- Professional.
- Modern.
- Accessible.
- Uncluttered.
- Human.
- Trustworthy.
- Non-judgmental.

Avoid making it look like a medical records portal or an overly gamified social network.

41. Design system

Plan:

- Primary colours.
- Secondary colours.
- Background colours.
- Accent colours.
- Typography.
- Font sizes.
- Font weights.
- Spacing.
- Grid system.
- Border styles.
- Corner radii.
- Shadows.
- Icons.
- Illustration style.
- Button styles.
- Input styles.
- Cards.
- Navigation components.
- Charts.
- Progress indicators.
- Modal windows.
- Loading states.
- Error states.
- Empty states.
- Success states.

42. Screen inventory

Before development, create a complete screen list.

App area | Screens to design
Entry | Splash, welcome, onboarding
Authentication | Sign up, login, reset password
Setup | Consent, preferences, initial assessment
Main | Home dashboard, navigation
Learning | Course library, course details, lessons
Exercises | Exercise library, instructions, exercise flow, results
Reflection | Mood check-in, journal, thought records
Progress | Progress dashboard, reports, history
AI | Chat, conversation history, AI limitations
Personal | Profile, settings, saved content
Support | Help centre, crisis support, contact
Payments | Pricing, subscription, checkout, billing
Administration | Content management, analytics, user support

43. User experience considerations

For every screen, consider:

- What is the purpose?
- What does the user need to understand?
- What is the primary action?
- What is the secondary action?
- What information is required?
- What information is optional?
- What happens when the user makes an error?
- What happens if the user exits?
- What happens if they lose connectivity?
- What happens if they return later?
- Is the screen accessible?
- Is the language understandable?
- Is there unnecessary cognitive load?

44. Accessibility

Plan for:

- Screen readers.
- Semantic labels.
- Keyboard navigation.
- Text resizing.
- High contrast.
- Colour-blind-friendly design.
- Captions.
- Audio transcripts.
- Reduced motion.
- Clear focus indicators.
- Large touch targets.
- Dyslexia-friendly reading options where useful.
- Simple language.
- Multiple languages.
- Low-bandwidth operation.

Aim for WCAG 2.2 AA accessibility standards where applicable.

PART 9 — TECHNICAL ARCHITECTURE

Now you move from what the app does to how the app will actually work.

45. Platform decisions

Choose your initial platforms:

- iOS.
- Android.
- Web application.
- Progressive Web App.
- Tablet support.
- Desktop administration portal.

Decide whether to build:

- Native applications.
- Cross-platform applications.
- A responsive web application.
- A combination.

46. Technology stack

Possible technology choices:

Layer | Possible technologies
Mobile frontend | Flutter, React Native, native Swift/Kotlin
Web frontend | React, Next.js
Backend | Node.js, Python, Java
Database | PostgreSQL
Authentication | Managed identity provider
Cloud infrastructure | AWS, Azure, Google Cloud
File storage | Secure cloud object storage
Analytics | Privacy-conscious analytics platform
Notifications | Firebase Cloud Messaging, APNs
AI integration | Approved LLM API
Content management | Custom CMS or headless CMS
Payments | App Store, Google Play, or supported payment provider

These are options, not a mandatory combination.

47. System architecture

Plan the components and how they interact.

<box border radius="lg" padding={3} gap={2} align=center> <box background="rgba(59,130,246,0.10)" radius="md" padding={3} width="100%" align=center> **User interfaces**

<text color="secondary" size="xs">iOS · Android · Web</text>


</box> <icon name="arrow-down" color="secondary" size="lg"/> <box background="rgba(16,185,129,0.10)" radius="md" padding={3} width="100%" align=center> **Application backend / API**

<text color="secondary" size="xs">Authentication · Business logic · Permissions</text>


</box> <icon name="arrow-down" color="secondary" size="lg"/> <grid columns={2} gap={2}> <grid-item> <box border radius="md" padding={2} align=center> **User database**

    <text size="xs" color="secondary">Profiles · Preferences</text>
  </box>
</grid-item>
<grid-item>
  <box border radius="md" padding={2} align=center>
    **CBT engine**

    <text size="xs" color="secondary">Lessons · Exercises</text>
  </box>
</grid-item>
<grid-item>
  <box border radius="md" padding={2} align=center>
    **AI services**

    <text size="xs" color="secondary">Approved AI workflows</text>
  </box>
</grid-item>
<grid-item>
  <box border radius="md" padding={2} align=center>
    **Analytics**

    <text size="xs" color="secondary">Product · Outcomes</text>
  </box>
</grid-item>
<grid-item>
  <box border radius="md" padding={2} align=center>
    **Notifications**

    <text size="xs" color="secondary">Reminders · Messaging</text>
  </box>
</grid-item>
<grid-item>
  <box border radius="md" padding={2} align=center>
    **Administration**

    <text size="xs" color="secondary">CMS · Operations</text>
  </box>
</grid-item>


</grid> </box>

48. Database planning

Determine what information the application needs to store.

Potential database entities:

- Users.
- User profiles.
- Consent records.
- User preferences.
- Learning pathways.
- Courses.
- Lessons.
- Exercises.
- Exercise sessions.
- Thought records.
- Mood entries.
- Journal entries.
- Goals.
- Activities.
- Progress records.
- Notifications.
- AI conversations.
- Subscriptions.
- Payments.
- Feedback.
- Support requests.
- Clinical content versions.
- Audit logs.

For every entity, establish:

- What data is stored?
- Why is it stored?
- Who can access it?
- How long is it retained?
- Can users edit it?
- Can users delete it?
- Is it encrypted?
- Is it included in backups?
- Can it be exported?
- Is it shared with third parties?

Mental health information should be treated as highly sensitive data.

49. API planning

Document:

- Authentication endpoints.
- User profile endpoints.
- Consent endpoints.
- Course endpoints.
- Lesson endpoints.
- Exercise endpoints.
- Journal endpoints.
- Mood tracking endpoints.
- Progress endpoints.
- AI interaction endpoints.
- Notification endpoints.
- Subscription endpoints.
- Administration endpoints.
- Feedback endpoints.

Define request formats, response formats, validation rules, error handling and permissions.

50. Infrastructure and reliability

Consider:

- Hosting.
- Database hosting.
- Development environment.
- Staging environment.
- Production environment.
- Domain management.
- SSL/TLS.
- Backups.
- Disaster recovery.
- Monitoring.
- Logging.
- Error tracking.
- Performance monitoring.
- Server scaling.
- API rate limits.
- Deployment pipelines.
- Rollback procedures.
- Service availability.
- Incident response.

51. Security engineering

This deserves a dedicated security plan.

- Encryption in transit.
- Encryption at rest.
- Secure authentication.
- Strong access control.
- Role-based permissions.
- Multi-factor authentication for privileged accounts.
- Secure secret management.
- Input validation.
- API security.
- Rate limiting.
- Protection against common web vulnerabilities.
- Secure session management.
- Database access restrictions.
- Audit trails.
- Dependency scanning.
- Security testing.
- Penetration testing by authorised professionals.
- Backup protection.
- Incident response.
- Breach notification procedures.

Do not use sensitive user journal entries or identifiable mental health records as general-purpose AI training data.

PART 10 — PRIVACY, LEGAL AND REGULATORY PLANNING

52. Data privacy

Establish a complete privacy policy and data governance framework.

Questions to resolve:

- What personal data do you collect?
- What mental health data do you collect?
- What is the legal basis for processing?
- What requires explicit consent?
- Where is data stored?
- Who processes it?
- Is data shared with AI providers?
- Is data transferred internationally?
- Can users access their data?
- Can users correct their data?
- Can users delete their data?
- How long is data retained?
- What happens after account deletion?
- How are backups handled?
- What happens if a user withdraws consent?

53. Legal documentation

Potential documents:

- Terms of service.
- Privacy policy.
- Cookie policy, where applicable.
- Informed consent documents.
- AI disclosure.
- Medical/clinical disclaimer.
- Subscription terms.
- Refund policy.
- Community guidelines.
- Acceptable use policy.
- Data processing agreements.
- Vendor agreements.
- Clinical governance policy.
- Incident response policy.

54. Regulatory considerations

Regulatory requirements depend on the countries where you operate, the people you serve, the data you process and the claims you make.

For example:

- Nigeria Data Protection Act 2023 and applicable NDPC requirements.
- GDPR, where applicable.
- UK GDPR and relevant UK data protection requirements.
- HIPAA, where applicable to covered entities and business associates in the US.
- Relevant US state privacy laws.
- Children's privacy requirements.
- Apple App Store policies.
- Google Play health app policies.
- Consumer protection regulations.
- Medical device or Software as a Medical Device (SaMD) regulations, where applicable.

A particularly important distinction: an app offering general CBT education is not necessarily regulated in the same way as software claiming to diagnose, treat or clinically manage a mental health condition.

Get a regulatory assessment before making clinical treatment claims or launching in multiple jurisdictions.

PART 11 — AI, INTELLIGENCE AND PERSONALISATION ARCHITECTURE

If your app will have AI, do not treat it as simply adding a chatbot to the application. Plan it as an independent system with defined capabilities, restrictions and governance.

55. AI behaviour specification

Document:

- AI identity.
- AI purpose.
- Tone of voice.
- Communication style.
- Allowed topics.
- Restricted topics.
- Approved psychological knowledge.
- Response structure.
- Memory policy.
- Personalisation rules.
- Escalation rules.
- Refusal behaviour.
- Uncertainty handling.
- Hallucination prevention.
- Source attribution.
- Human oversight.

56. AI interaction types

Consider separate AI experiences rather than one chatbot that does everything.

AI component | Responsibility
CBT tutor | Explains CBT concepts
Thought record assistant | Guides structured thought examination
Learning assistant | Explains lessons
Reflection assistant | Helps organise user reflections
Exercise recommender | Suggests approved exercises
Progress summariser | Summarises recorded activity
Navigation assistant | Helps users find app features
Support assistant | Answers non-clinical product questions

57. AI safety architecture

Plan:

- Input safety checks.
- Output safety checks.
- Crisis-related detection.
- Restricted-response handling.
- Approved knowledge retrieval.
- Prompt injection protection.
- Sensitive information controls.
- Human review policies.
- AI version tracking.
- Conversation deletion.
- AI performance evaluation.
- Incident reporting.

Create a test suite covering normal conversations, ambiguous requests, misinformation, crisis disclosures, requests for diagnosis, inappropriate therapeutic advice and attempts to override the AI's instructions.

58. AI memory and context

Determine whether the AI remembers:

- User-selected goals.
- Completed lessons.
- Previously completed exercises.
- User communication preferences.
- User-approved summaries.
- Previous conversations.

Decide:

- What is remembered?
- Why is it remembered?
- How long is it remembered?
- Can the user inspect it?
- Can the user delete it?
- Can the user disable memory?
- Is information shared between different AI features?

My recommendation is to begin with limited, transparent memory rather than unrestricted access to a user's entire psychological history.

59. AI evaluation

Measure:

- Factual accuracy.
- CBT conceptual accuracy.
- Appropriateness of recommendations.
- Safety compliance.
- Empathy and communication quality.
- Consistency.
- Bias.
- Cultural sensitivity.
- Response latency.
- Cost per interaction.
- User satisfaction.

Have qualified clinical reviewers assess a representative set of outputs before and after significant model or prompt changes.

PART 12 — BUSINESS MODEL AND FINANCIAL PLANNING

A good application also needs an economically sustainable operating model.

60. Business model

Possible models:

- Freemium.
- Monthly subscription.
- Annual subscription.
- One-time purchase.
- Institutional licensing.
- University partnerships.
- Employer terapia programmes.
- Therapist subscriptions.
- B2B2C partnerships.
- Sponsored access funded by organisations.
- Government or NGO partnerships.

For a mental health app, be especially cautious with advertising models that monetise sensitive psychological information.

61. Feature monetisation

Determine what belongs in each pricing tier.

Example:

Feature | Free | Premium
CBT education | Selected lessons | Full library
Thought records | Basic | Advanced features
Mood tracking | Basic | Extended insights
Journal | Limited functionality | Advanced functionality
Learning pathways | Introductory | Full access
AI assistant | Limited, if offered | Expanded usage
Progress reports | Basic | Advanced
Audio content | Selected | Full library

Keep crisis resources and essential safety information accessible regardless of subscription status.

62. Pricing strategy

Research:

- Willingness to pay.
- Competitor prices.
- Local purchasing power.
- Monthly versus annual preferences.
- Student pricing.
- Family or organisational pricing.
- Free trial preferences.
- Subscription conversion.
- Cancellation rates.
- Payment methods.
- Regional pricing.

If launching in Nigeria or other markets with different purchasing power, assess local payment methods, pricing and currency requirements rather than assuming US or European subscription prices will work.

63. Financial projections

Build a financial model covering:

Initial costs

- Research.
- Product strategy.
- UX/UI design.
- Software development.
- Clinical consultation.
- Content production.
- Legal advice.
- Security assessment.
- Testing.
- Launch marketing.

Recurring costs

- Cloud infrastructure.
- AI API usage.
- Software licences.
- Staff salaries.
- Clinical review.
- Customer support.
- Content updates.
- Security maintenance.
- Payment processing.
- Marketing.
- Regulatory compliance.

Revenue

- Subscriptions.
- Institutional contracts.
- Licensing.
- Partnerships.
- Other approved revenue streams.

64. Unit economics

Calculate:

- Customer acquisition cost (CAC).
- Lifetime value (LTV).
- Average revenue per user.
- Free-to-paid conversion.
- Monthly recurring revenue.
- Annual recurring revenue.
- Gross margin.
- Churn.
- Subscription renewal.
- AI cost per active user.
- Infrastructure cost per active user.
- Customer support cost.

For example, if AI interactions are expensive, you need to know how increasing chatbot usage affects your gross margin.

65. Business administration

Plan:

- Business registration.
- Ownership structure.
- Intellectual property ownership.
- Trademark.
- Copyright.
- Contracts.
- Accounting.
- Tax.
- Insurance.
- Vendor management.
- Partnership agreements.
- Investor strategy.
- Funding requirements.
- Financial reporting.

PART 13 — COMPETITOR AND MARKET ANALYSIS

66. Competitor research

Study existing products such as:

<box gap={3}> <row align=start gap={3}> <AsyncImage query="Wysa mental health app logo" aspectRatio="1:1" maxWidth="76px" fit="contain"/> <box flex="1" gap={1}> **<Entity value="Wysa" category="mobile_app" disambig="AI mental health support app"/>**

  Study its conversational support, self-help tools and AI experience.

  <Link url="https://www.wysa.com/" title="Official website"/>
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="MindShift CBT app logo" aspectRatio="1:1" maxWidth="76px" fit="contain"/> <box flex="1" gap={1}> **<Entity value="MindShift CBT" category="mobile_app" disambig="Anxiety-focused CBT self-help app"/>**

  Study its CBT education, anxiety tools and practical exercises.

  <Link url="https://www.anxietycanada.com/resources/mindshift-cbt/" title="Official resource"/>
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="MindDoc mental health app logo" aspectRatio="1:1" maxWidth="76px" fit="contain"/> <box flex="1" gap={1}> **<Entity value="MindDoc" category="mobile_app" disambig="Mental health monitoring and support app"/>**

  Study its mood monitoring, mental health insights and user experience.

  <Link url="https://minddoc.com/" title="Official website"/>
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="Sanvello app logo" aspectRatio="1:1" maxWidth="76px" fit="contain"/> <box flex="1" gap={1}> **<Entity value="Sanvello" category="mobile_app" disambig="Mental health and terapia app"/>**

  Study its self-care tools, guided programmes and service model.

  <Link url="https://www.sanvello.com/" title="Official website"/>
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="Headspace app logo" aspectRatio="1:1" maxWidth="76px" fit="contain"/> <box flex="1" gap={1}> **<Entity value="Headspace" category="mobile_app" disambig="Meditation and mental wellness app"/>**

  Study its content presentation, onboarding, subscription and engagement design.

  <Link url="https://www.headspace.com/" title="Official website"/>
</box>


</row> </box>

67. Competitor analysis framework

For every competitor, investigate:

- Target audience.
- Core positioning.
- Main features.
- CBT methodology.
- Clinical credibility.
- AI capabilities.
- Onboarding.
- User interface.
- Learning experience.
- Personalisation.
- Progress tracking.
- Pricing.
- Free features.
- Premium features.
- Privacy policy.
- App reviews.
- User complaints.
- Accessibility.
- Strengths.
- Weaknesses.
- Market positioning.
- Opportunities to differentiate.

68. Market differentiation

Your competitive advantage could come from:

- Better structured CBT learning.
- More engaging exercises.
- Stronger clinical content governance.
- Culturally relevant examples.
- More accessible pricing.
- Better African market localisation.
- Lower-bandwidth operation.
- Better AI-guided practice.
- Stronger privacy.
- More useful progress visualisation.
- Therapist-supported programmes.
- More transparent evidence and limitations.

Do not try to beat every competitor by having more features. Aim to solve a clearly defined problem better.

PART 14 — TESTING AND QUALITY ASSURANCE

69. Functional testing

Test every feature.

- Registration.
- Login.
- Password recovery.
- User profiles.
- Onboarding.
- Consent.
- Lessons.
- Exercises.
- Journaling.
- Mood tracking.
- Progress.
- Notifications.
- Payments.
- AI conversations.
- Account deletion.
- Data export.
- Administration.

70. UX testing

Test:

- Navigation clarity.
- Onboarding completion.
- Exercise comprehension.
- Content readability.
- Button placement.
- Information hierarchy.
- User confidence.
- Cognitive load.
- Accessibility.
- Error recovery.
- Time required to complete exercises.

71. Clinical testing

This is different from ordinary software testing.

Test whether:

- Exercises follow their intended CBT principles.
- Instructions are clinically appropriate.
- Users understand the exercises.
- The app stays within its intended scope.
- Recommendations are appropriate.
- The language avoids harmful assumptions.
- Crisis responses are safe.
- Content is suitable for the intended population.

Clinical review should be conducted by appropriately qualified professionals.

72. Technical testing

- Unit testing.
- Integration testing.
- API testing.
- End-to-end testing.
- Load testing.
- Performance testing.
- Security testing.
- Accessibility testing.
- Device compatibility.
- Offline testing.
- Backup restoration testing.
- Database integrity.
- Payment testing.
- AI regression testing.

73. Beta testing

Run a controlled beta programme.

Possible participants:

- Target users.
- University students, if relevant.
- Working professionals.
- CBT practitioners.
- Clinical psychologists.
- Accessibility testers.

Gather:

- Bugs.
- Confusing features.
- Missing functionality.
- User satisfaction.
- Content feedback.
- Completion rates.
- Safety concerns.
- Feature requests.

Do not treat a small beta as proof of clinical effectiveness.

PART 15 — ANALYTICS AND SUCCESS MEASUREMENT

74. Product analytics

Track:

- Downloads.
- Registrations.
- Onboarding completion.
- Daily active users.
- Weekly active users.
- Monthly active users.
- Session duration.
- Lesson starts.
- Lesson completion.
- Exercise starts.
- Exercise completion.
- Repeat exercise usage.
- Feature usage.
- Retention.
- Churn.
- Subscription conversion.
- Notification engagement.

Use privacy-conscious analytics. Avoid sending raw journal entries, sensitive thought records or identifiable mental health disclosures to general analytics platforms.

75. Therapeutic outcome measurement

This is separate from product engagement.

Possible outcomes include:

- Improved CBT knowledge.
- Improved ability to identify cognitive distortions.
- Improved ability to generate balanced thoughts.
- Increased use of CBT techniques.
- Improved self-reported coping ability.
- Changes in validated symptom measures, where appropriate.
- Improved functioning.
- Maintenance of acquired skills.

Potential measurement tools include:

- PHQ-9.
- GAD-7.
- WHO-5.
- Other validated measures appropriate to the population and intended use.

Important considerations:

- These measures are not interchangeable.
- Some require permission, licensing or particular administration conditions.
- They are not automatically diagnostic tools.
- Screening scores should not be presented as a diagnosis.
- Some questionnaires contain questions that require safety-response planning.
- A clinical expert should select and interpret measures.

76. Key performance indicators

Establish a balanced KPI framework.

Area | Example KPI
Acquisition | New registrations
Activation | First exercise completion
Engagement | Weekly active users
Learning | Lesson completion
Practice | Repeat CBT exercise usage
Retention | 30-day retention
Satisfaction | User satisfaction
Business | Paid conversion
Financial | Monthly recurring revenue
Clinical | Change in selected outcome measures
Safety | Incidents reviewed and resolved
Quality | Content review completion

Avoid treating longer screen time, more chatbot messages or more frequent mood check-ins as proof that someone is getting better.

PART 16 — MARKETING, DISTRIBUTION AND GROWTH

77. Brand and positioning

Define:

- Brand promise.
- Brand message.
- Brand voice.
- Visual identity.
- Audience-specific messaging.
- Value proposition.
- Trust signals.
- Clinical credibility.
- Differentiation.
- Communication guidelines.

78. Marketing channels

Consider:

- Website.
- Search engine optimisation.
- Educational blog.
- Instagram.
- TikTok.
- YouTube.
- LinkedIn.
- University partnerships.
- Mental health organisations.
- Therapist referrals.
- Employer partnerships.
- Email newsletters.
- Public relations.
- Educational webinars.
- Community outreach.

79. Content marketing

You could publish educational content around:

- Understanding CBT.
- Cognitive distortions.
- How thought records work.
- Understanding overthinking.
- Behavioural activation.
- Emotional awareness.
- Anxiety education.
- Stress management.
- Common misconceptions about CBT.
- How to build healthy habits.

Keep educational content distinct from individualised clinical treatment.

80. Launch strategy

Plan:

- Pre-launch website.
- Waiting list.
- Beta recruitment.
- Early user feedback.
- Launch announcement.
- App Store listing.
- Google Play listing.
- Screenshots.
- Product demonstration.
- Promotional videos.
- Press materials.
- Partnership outreach.
- Customer support.
- Launch analytics.

81. Retention and growth

Consider:

- Personal learning plans.
- New content releases.
- Optional reminders.
- Progress reviews.
- User feedback.
- Referral programmes.
- Institutional partnerships.
- Community education.
- New learning pathways.

Growth should not rely on creating anxiety, guilt or psychological dependence.

PART 17 — OPERATIONS AND LONG-TERM MANAGEMENT

82. Team structure

Potential team members:

Role | Responsibility
Founder / Product owner | Vision and decisions
Product manager | Product planning
UI/UX designer | User experience
Mobile developer | Mobile applications
Backend developer | Server and APIs
Web developer | Web application
AI engineer | AI architecture
CBT psychologist | Clinical quality
Clinical content writer | Educational material
QA engineer | Software testing
Security specialist | Security assurance
Legal/privacy adviser | Compliance
Marketing specialist | Acquisition and growth
Customer support | User assistance

One person can occupy multiple roles in an early-stage project, but clinical and security responsibilities must still be competently covered.

83. Customer support

Plan:

- Help centre.
- FAQs.
- Email support.
- Technical support.
- Billing support.
- Account assistance.
- Data deletion requests.
- Privacy requests.
- Complaint handling.
- Feedback management.
- Incident escalation.

Establish response-time expectations and clearly communicate support operating hours.

84. Maintenance

Plan for:

- Operating system updates.
- Device compatibility.
- Bug fixes.
- Security patches.
- Database maintenance.
- Infrastructure costs.
- AI model changes.
- API changes.
- Content updates.
- Clinical reviews.
- Regulatory updates.
- Payment provider changes.
- App Store policy changes.

85. Incident management

Define procedures for:

- Data breaches.
- Security vulnerabilities.
- AI safety failures.
- Incorrect psychological content.
- Harmful exercise recommendations.
- Payment failures.
- Service outages.
- Loss of data.
- User complaints.
- Clinical safety concerns.

Every incident should have an owner, severity level, escalation route, documentation and resolution process.

PART 18 — PROJECT MANAGEMENT AND DEVELOPMENT ROADMAP

86. Product requirements documentation

Before coding, create a comprehensive Product Requirements Document (PRD).

It should contain:

1. Product overview.
2. Problem statement.
3. Product vision.
4. Target audience.
5. User personas.
6. User needs.
7. Product objectives.
8. Functional requirements.
9. Non-functional requirements.
10. Clinical requirements.
11. Safety requirements.
12. Privacy requirements.
13. Technical architecture.
14. User journeys.
15. Screen inventory.
16. Feature specifications.
17. User stories.
18. Acceptance criteria.
19. Analytics requirements.
20. Integration requirements.
21. Dependencies.
22. Risks.
23. Constraints.
24. Launch requirements.

87. User stories

Translate features into user stories.

For example:

Mood tracking

"As a user, I want to record my mood so that I can reflect on how my emotions change over time."

Acceptance criteria:

- User can select an emotion.
- User can record intensity.
- User can optionally add a note.
- User can save the entry.
- User can view previous entries.
- User can delete an entry.
- Data is associated with the correct account.
- Data is protected by appropriate permissions.

Create user stories for every important feature.

88. Development phases

<box border radius="lg" padding={3} gap={3}> <list connector="solid" marker="number" gap={3}> <list-item> **Phase 1 — Discovery and research**

  <text color="secondary" size="xs">Product validation</text>

  - Market research.
  - User research.
  - Competitor research.
  - Clinical consultation.
  - Problem definition.
  - Product positioning.
</list-item>
<list-item>
  **Phase 2 — Product strategy**

  <text color="secondary" size="xs">Requirements</text>

  - Product scope.
  - Feature prioritisation.
  - User personas.
  - User journeys.
  - Business model.
  - PRD.
</list-item>
<list-item>
  **Phase 3 — Clinical and content design**

  <text color="secondary" size="xs">Therapeutic foundation</text>

  - CBT framework.
  - Educational curriculum.
  - Exercise library.
  - Clinical review.
  - Safety protocols.
</list-item>
<list-item>
  **Phase 4 — UX/UI design**

  <text color="secondary" size="xs">Product experience</text>

  - Wireframes.
  - User flows.
  - Design system.
  - High-fidelity prototypes.
  - Usability testing.
</list-item>
<list-item>
  **Phase 5 — Technical planning**

  <text color="secondary" size="xs">Engineering preparation</text>

  - Architecture.
  - Database.
  - API specifications.
  - Security design.
  - Infrastructure.
</list-item>
<list-item>
  **Phase 6 — Development**

  <text color="secondary" size="xs">Implementation</text>

  - Frontend.
  - Backend.
  - CBT functionality.
  - Content management.
  - AI integration, if included.
  - Payments.
</list-item>
<list-item>
  **Phase 7 — Testing and validation**

  <text color="secondary" size="xs">Quality and safety</text>

  - Functional testing.
  - Security testing.
  - Clinical review.
  - AI safety testing.
  - Beta testing.
</list-item>
<list-item>
  **Phase 8 — Launch preparation**

  <text color="secondary" size="xs">Operational readiness</text>

  - Legal review.
  - Store submission.
  - Customer support.
  - Marketing.
  - Monitoring.
</list-item>
<list-item>
  **Phase 9 — Launch and improvement**

  <text color="secondary" size="xs">Continuous development</text>

  - User feedback.
  - Bug fixes.
  - Analytics.
  - Content improvements.
  - New features.
  - Clinical outcome evaluation.
</list-item>


</list> </box>

89. Feature prioritisation

You cannot build everything simultaneously.

Use a prioritisation framework:

Priority | Meaning
P0 | Essential for safety and launch
P1 | Core product functionality
P2 | Important improvements
P3 | Future enhancements

For example:

P0

- Privacy and security.
- Clear product limitations.
- Crisis support information.
- Basic onboarding.
- Core CBT content.
- Core CBT exercises.
- Account and data management.

P1

- Mood tracking.
- Thought records.
- Learning pathways.
- Progress tracking.
- Notifications.
- Basic analytics.

P2

- AI learning assistant.
- Advanced personalisation.
- Audio lessons.
- Advanced reporting.
- Offline content.

P3

- Therapist portal.
- Institutional dashboards.
- Advanced integrations.
- Additional languages.
- Group programmes.

The precise priority depends on your intended users and clinical scope. Some features that appear optional can become essential for a particular product's safety or regulatory requirements.

PART 19 — ADDITIONAL AREAS PEOPLE OFTEN FORGET

These are less obvious, but can become important when the product grows.

90. Cultural adaptation and localisation

Especially important if your app will serve users across different countries.

- Language translation.
- Cultural adaptation of examples.
- Local terminology.
- Local mental health beliefs.
- Local stigma considerations.
- Local emergency services.
- Local professional referral networks.
- Local payment methods.
- Currency support.
- Time zones.
- Date formats.
- Regional accessibility.
- Religious and cultural sensitivity.
- Different understandings of family, relationships and work.

Translation alone is not enough. CBT examples must make sense within the user's cultural environment.

91. Internet and device limitations

Plan for users who may have:

- Slow internet.
- Expensive mobile data.
- Older Android devices.
- Limited storage.
- Unreliable electricity.
- Shared phones.
- Limited technical knowledge.

Consider:

- Lightweight application size.
- Low-data mode.
- Offline lessons.
- Downloadable exercises.
- Automatic saving.
- Synchronisation when connectivity returns.
- Optimised images and audio.
- Minimal background data usage.

92. Trust and credibility

Users are trusting you with sensitive information.

Consider:

- Visible clinical advisory information.
- Clear author credentials.
- Evidence references.
- Transparent privacy practices.
- Clear AI disclosures.
- Honest product limitations.
- Transparent subscription terms.
- Security information.
- Contact information.
- Clear ownership and company information.
- Published content review standards.

93. Intellectual property

Determine ownership and licensing for:

- CBT worksheets.
- Psychological questionnaires.
- Educational material.
- Illustrations.
- Videos.
- Audio.
- Fonts.
- Icons.
- Software.
- AI prompts.
- Brand assets.
- Third-party libraries.
- Research material.

Do not assume that because a CBT worksheet is available online, you can reproduce and commercially distribute it.

94. Scientific evaluation and research

If you want the app to establish credibility beyond being a self-help product, consider a research programme.

Potential activities:

- Usability studies.
- Feasibility studies.
- Pilot studies.
- User acceptability studies.
- Pre/post outcome evaluation.
- Controlled studies.
- Longer-term follow-up.
- Independent clinical evaluation.
- Publication of findings.

Human-subject research requires appropriate ethical review, informed consent and research governance.

95. Integrations and partnerships

Potential integrations:

- Calendar services.
- Push notification providers.
- Payment providers.
- Secure video consultation providers.
- Professional referral directories.
- University terapia services.
- Employer terapia systems.
- Approved health record integrations, if appropriate.
- Research platforms.

Each integration needs a privacy, security and operational assessment.

PART 20 — THE ACTUAL PLANNING DOCUMENTS YOU SHOULD CREATE

Here is where everything comes together.

You should not try to hold this entire project in your head. Turn the planning process into a collection of structured documents.

<box border radius="lg" padding={3} gap={3}> <title size="lg">Master CBT app planning document checklist</title> <text color="secondary" size="xs">A working checklist of the major deliverables before development.</text> {@body const groups = [ {name:"Product strategy",items:["Product vision and mission","Problem statement","Product positioning and USP","Target audience research","User personas","Competitor analysis","Business model","Product scope and exclusions"]}, {name:"Clinical foundation",items:["Clinical framework specification","CBT curriculum","Intervention and exercise library","Clinical evidence bibliography","Clinical governance policy","Safety and crisis protocol","Clinical content approval process"]}, {name:"User experience",items:["User journey maps","Onboarding specification","Personalisation rules","Learning progression map","Feature inventory","Screen inventory","Wireframes","UI design system","Interactive prototype","Accessibility specification"]}, {name:"Technical specification",items:["Product Requirements Document","Functional requirements","Non-functional requirements","Technical architecture","Database schema","API specification","Security architecture","AI architecture, if applicable","Infrastructure plan"]}, {name:"Legal and privacy",items:["Privacy policy","Terms of service","Consent framework","Data inventory","Data retention policy","Regulatory assessment","Vendor agreements","Intellectual property register"]}, {name:"Business and finance",items:["Pricing strategy","Financial projections","Development budget","Operating budget","Unit economics","Marketing strategy","Distribution strategy","Launch plan"]}, {name:"Testing and operations",items:["QA test plan","Clinical validation plan","AI evaluation plan","Security test plan","Beta testing plan","Analytics specification","Incident response plan","Maintenance plan","Customer support procedures"]} ]} {@body const [done,setDone] = DIL.useState({})} {@body const total = groups.reduce((s,g)=>s+g.items.length,0)} {@body const count = Object.values(done).filter(Boolean).length} <box gap={1}> <row justify="between" align=center> **Planning completion** <title size="xl" color="success" tabularNums>{Math.round(count/total*100)}%</title> </row> <box background="surface-tertiary" height="8px" radius="full" clip> <box height="8px" radius="full" background="#16A34A" width={`${count/total*100}%`}/> </box> <text color="secondary" size="xs" tabularNums>{count} of {total} deliverables completed</text> </box> {#each groups as group,i} <divider color="subtle"/> <box gap={2}> <row align=center justify="between"> **{i+1}. {group.name}** <badge>{group.items.filter(x=>done[x]).length}/{group.items.length}</badge> </row> {#each group.items as item} <checkbox key={item} checked={!!done[item]} onChange={v=>setDone(old=>({...old,[item]:v}))}>{item}</checkbox> {/each} </box> {/each} <button block color="secondary" variant="outline" onClick={()=>setDone({})}>Reset checklist</button> </box>

PART 21 — HOW I WOULD ACTUALLY APPROACH THE PROJECT

Having identified all these areas, I would avoid starting with coding or designing individual screens.

I would approach the project in the following order.

Stage 1: Define the product

First establish:

- What exactly is the app?
- Who is it for?
- What problem does it solve?
- What kind of CBT experience does it provide?
- What does it do differently?
- What are its boundaries?

Deliverable: Product strategy document.

Stage 2: Establish the clinical foundation

Before developing exercises:

- Choose the CBT framework.
- Define the target psychological needs.
- Design the curriculum.
- Identify the exercises.
- Consult clinical professionals.
- Define safety procedures.
- Establish evidence and content standards.

Deliverable: Clinical and therapeutic framework document.

Stage 3: Design the complete experience

Then determine:

- What happens when someone opens the app?
- How do they understand their needs?
- How do they select a pathway?
- How do they learn CBT?
- How do they practise?
- How do they track their development?
- How do they become independent?

Deliverable: User journey maps, feature specifications and wireframes.

Stage 4: Specify every feature

For every feature, document:

- Purpose.
- User problem.
- Functionality.
- User inputs.
- System behaviour.
- Outputs.
- Data requirements.
- Screens.
- Error states.
- Privacy requirements.
- Safety requirements.
- Acceptance criteria.

Deliverable: Detailed Product Requirements Document.

Stage 5: Plan the technical system

Determine:

- Platforms.
- Technology stack.
- Database.
- Backend.
- API.
- Authentication.
- AI architecture.
- Security.
- Infrastructure.
- Third-party integrations.

Deliverable: Technical architecture document.

Stage 6: Plan the business

Determine:

- Business model.
- Pricing.
- Budget.
- Revenue.
- Operating expenses.
- Competitor positioning.
- Marketing.
- Partnerships.
- Launch strategy.

Deliverable: Business plan and financial model.

Stage 7: Prototype and validate

Create an interactive prototype and test the complete user experience before investing heavily in development.

Deliverable: Validated interactive prototype.

Stage 8: Develop, test and launch

Only after the foundational planning is sufficiently complete should you move into full development, clinical review, security testing, beta testing and launch preparation.

PART 22 — MY RECOMMENDED OVERALL APP STRUCTURE

To make this more concrete, here is one possible high-level structure for the actual application.

<box border radius="lg" padding={3} gap={3}> <box align=center gap={1}> <title size="2xl">Your CBT App</title> <text color="secondary" size="xs">Proposed application architecture</text> </box> <grid columns={2} gap={2}> <grid-item> <AsyncImage query="minimal mental health mobile app home dashboard UI" aspectRatio="5:4" width="100%"/> **01. Home**

  <text color="secondary" size="xs">Daily overview, recommendations and quick actions.</text>
</grid-item>
<grid-item>
  <AsyncImage query="mobile CBT learning course app interface" aspectRatio="5:4" width="100%"/>
  **02. Learn**

  <text color="secondary" size="xs">CBT courses, lessons and educational resources.</text>
</grid-item>
<grid-item>
  <AsyncImage query="mobile cognitive behavioral thought record worksheet UI" aspectRatio="5:4" width="100%"/>
  **03. Practise**

  <text color="secondary" size="xs">Thought records, CBT worksheets and exercises.</text>
</grid-item>
<grid-item>
  <AsyncImage query="mental health mood tracking journal mobile app interface" aspectRatio="5:4" width="100%"/>
  **04. Reflect**

  <text color="secondary" size="xs">Mood tracking, journaling and self-reflection.</text>
</grid-item>
<grid-item>
  <AsyncImage query="mental wellness app progress analytics dashboard mobile" aspectRatio="5:4" width="100%"/>
  **05. Progress**

  <text color="secondary" size="xs">Skills, personal goals and progress reports.</text>
</grid-item>
<grid-item>
  <AsyncImage query="AI conversational assistant chat mobile application interface" aspectRatio="5:4" width="100%"/>
  **06. CBT Assistant**

  <text color="secondary" size="xs">AI-supported CBT education and structured practice.</text>
</grid-item>


</grid> <divider color="subtle"/> **Supporting systems** - Profile and account management. - Notifications and reminders. - Settings and accessibility. - Privacy and consent. - Help and crisis support. - Subscription and payments. </box>

This is a possible information architecture, not a requirement to have six separate navigation tabs.

The most important strategic decision

There is one thing I would establish before doing anything else:

What kind of CBT app are you actually trying to build?

There are three substantially different product directions:

<box border radius="lg" padding={3} gap={3}> <box gap={1}> <badge color="success">Direction A</badge> **A structured CBT learning and self-help app**

Users learn CBT concepts, complete worksheets, practise techniques and monitor their progress.

<text color="secondary" size="xs">Emphasis: Courses, educational content, interactive exercises and progress tracking.</text>


</box> <divider color="subtle"/> <box gap={1}> <badge color="info">Direction B</badge> **An AI-assisted CBT companion**

Users interact with an AI that helps them understand CBT concepts, reflect on thoughts and practise approved exercises.

<text color="secondary" size="xs">Emphasis: Conversational experiences, personalisation, AI safety and guided practice.</text>


</box> <divider color="subtle"/> <box gap={1}> <badge color="discovery">Direction C</badge> **A comprehensive digital CBT platform**

A more extensive platform combining structured CBT programmes, AI assistance, progress tracking, professional support and potentially therapist-facing tools.

<text color="secondary" size="xs">Emphasis: A complete therapeutic ecosystem, clinical governance, integrations and scalability.</text>


</box> </box>

You could eventually combine all three, but choosing your initial direction will determine your architecture, budget, team, clinical responsibilities and development priorities.

My recommendation: Plan the long-term vision broadly, but define a very clear first version. Build the core CBT learning and practice experience exceptionally well before introducing complicated AI or therapist systems.

The next logical piece of work is to turn this entire blueprint into a formal CBT App Master Product Planning Document, with individual sections for product strategy, clinical framework, features, user journeys, screen-by-screen specifications, database requirements, business strategy and development requirements. That document would become the foundation from which the actual app is designed and built.


Do you mean CBT = Cognitive Behavioural Therapy or CBT = Computer-Based Testing?

I found resources for both, and I can put together a comprehensive directory of open-source materials, repositories, archives, datasets, books, research papers and downloadable resources.

1. If you mean Cognitive Behavioural Therapy

Some starting points:

- CBT resources on GitHub (https://github.com/topics/cognitive-behavioral-therapy?utm_source=chatgpt.com)
- CBT open-source projects (https://github.com/topics/cbt?utm_source=chatgpt.com)
- CBT Mental Health Toolkit (https://github.com/alexcoledev/cbt-toolkit?utm_source=chatgpt.com) – interactive tools and worksheets.
  GitHub
  +1
- VA Public Domain CBT-I Materials (https://www.med.upenn.edu/cbti/vamaterials.html?utm_source=chatgpt.com) – public-domain insomnia therapy materials.
  Perelman School of Medicine
- Open Access Mental Health Resources (https://www.aptmentalhealthtraining.com/open-access-resources.html?utm_source=chatgpt.com).
  APT USA

2. If you mean Computer-Based Testing

Some starting points:

- TCExam (https://github.com/tecnickcom/tcexam?utm_source=chatgpt.com) – open-source examination platform.
- GitHub CBT repositories (https://github.com/topics/cbt?utm_source=chatgpt.com)
- Open-source exam software repositories (https://github.com/topics/exam?utm_source=chatgpt.com)
- Computer-Based Test project (https://github.com/CodeLuminary/Computer-Based-Test?utm_source=chatgpt.com).
  GitHub
  +1

Which CBT are you researching?

Once clarified, I'll compile a much larger directory, including:

- GitHub and GitLab repositories.
- Free books, PDFs and manuals.
- Internet Archive collections.
- Research papers and academic libraries.
- Public datasets and question banks (where applicable).
- Open-source software and applications.
- Free courses, videos and training materials.
- Downloadable ZIPs and archived resources.

- # Complete CBT platform: open-source research and implementation directory

<text color="secondary" size="sm">Research scope: Global resources, with emphasis on Nigeria and Africa · Examination targets: WAEC, JAMB, NECO, universities and professional certification · Research date: December 2026</text>

The objective is to build a complete, extensible Computer-Based Testing platform—not merely an online quiz application.

The research should cover six interconnected systems:

1. CBT application: candidate registration, examination scheduling, question delivery, timers and submissions.
2. Question-bank management: MCQs, theory questions, mathematics, diagrams, images, audio and structured question metadata.
3. Examination administration: schools, examination bodies, subjects, centres, candidates, invigilators and administrators.
4. Assessment engine: randomisation, marking, scoring, negative marking, grading and result processing.
5. Examination security: authentication, controlled examination environments, audit trails and fraud prevention.
6. Infrastructure: databases, APIs, offline examination delivery, synchronisation, analytics and backups.

1. Recommended platform architecture

<box border radius="lg" padding={3} gap={2}> <box background="rgba(59,130,246,0.10)" radius="md" padding={3} align="center"> **CBT MANAGEMENT PLATFORM**

<text color="secondary" size="xs">Super administrators · Examination bodies · Schools · Candidates · Invigilators</text>


</box> <box align="center"> <icon name="arrow-down" color="secondary" size="lg"/> </box> <grid columns={2} gap={2}> {#each [{a:"Candidate management",b:"Registration and identity"},{a:"Question bank",b:"MCQs and theory"},{a:"Exam engine",b:"Delivery and timers"},{a:"Assessment engine",b:"Scoring and grading"},{a:"Administration",b:"Centres and schedules"},{a:"Reporting",b:"Results and analytics"}] as x} <grid-item> <box border radius="md" padding={2} gap={1}> **{x.a}** <text color="secondary" size="xs">{x.b}</text> </box> </grid-item> {/each} </grid> <box align="center"> <icon name="arrow-down" color="secondary" size="lg"/> </box> <box background="rgba(16,185,129,0.09)" radius="md" padding={3} align="center"> **APPLICATION AND INTEGRATION API**

<text color="secondary" size="xs">REST · JSON · QTI · LTI · Authentication · Audit events</text>


</box> <box align="center"> <icon name="arrow-down" color="secondary" size="lg"/> </box> <grid columns={3} gap={2}> {#each ["PostgreSQL","Redis","Object storage","Offline sync","Analytics","Backups"] as x} <grid-item> <box background="surface-secondary" radius="md" padding={2} align="center"> <text size="xs" weight="medium">{x}</text> </box> </grid-item> {/each} </grid> </box>

Recommended implementation strategy: use an established open-source examination platform as a foundation, then build the examination-body-specific workflows, question-bank integrations, Nigerian grading configuration and offline examination functionality around it.

Do not assume an existing LMS automatically satisfies the operational requirements of a high-stakes national examination.

2. Core open-source examination platforms

These are the most important repositories to examine before writing a new system.

2.1 Dedicated CBT and assessment systems

<box gap={3}> <row align=start gap={3}> <AsyncImage query="TCExam open source computer based assessment admin exam screen" aspectRatio="5:4" maxWidth="104px"/> <box flex="1" gap={1}> **1. TCExam**

  <badge color="success">Strong dedicated CBT candidate</badge>
  - Licence: AGPL-3.0-or-later.
  - Language: PHP.
  - Functions: authoring, scheduling, delivery, reporting and assessment.
  - Suitable for: schools, universities and examination centres.

  - Source: <Link url="https://github.com/tecnickcom/tcexam" title="Repository"/>
  - <Link url="https://tcexam.org/" title="Official website"/>
  - <Link url="https://tcexam.org/en/documentation" title="Documentation"/>
  - <Link url="https://github.com/tecnickcom/tcexam/releases" title="Downloads and releases"/>

  **Limitation:** Investigate its user experience, offline functionality, multi-tenant administration and modern integration requirements before adopting it.
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="TAO assessment platform test authoring dashboard" aspectRatio="5:4" maxWidth="104px"/> <box flex="1" gap={1}> **2. TAO Community Edition**

  <badge color="success">Strong assessment-first candidate</badge>
  - Licence: AGPL-3.0 for Community Edition.
  - Functions: assessment authoring, item banks, delivery and interoperability.
  - Standards: QTI and LTI.

  - Source: <Link url="https://github.com/oat-sa/tao" title="TAO repository"/>
  - <Link url="https://github.com/oat-sa" title="Organisation and related repositories"/>
  - <Link url="https://www.taotesting.com/" title="Official website"/>
  - <Link url="https://hub.taotesting.com/" title="Documentation and knowledge hub"/>

  **Limitation:** Confirm the precise Community Edition versus commercial feature boundaries, hosting requirements and supported extensions.
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="Moodle quiz question bank administration interface" aspectRatio="5:4" maxWidth="104px"/> <box flex="1" gap={1}> **3. Moodle**

  <badge color="success">Strong all-round foundation</badge>
  - Licence: GPL-3.0.
  - Language: PHP.
  - Database: PostgreSQL, MariaDB and other supported databases.
  - Functions: question bank, quizzes, grading, user roles, reporting and plugins.

  - Source: <Link url="https://github.com/moodle/moodle" title="Repository"/>
  - <Link url="https://download.moodle.org/" title="Download"/>
  - <Link url="https://docs.moodle.org/" title="User documentation"/>
  - <Link url="https://moodledev.io/" title="Developer documentation"/>
  - <Link url="https://docs.moodle.org/dev/Web_service_API_functions" title="Web service API"/>
  - <Link url="https://docs.moodle.org/en/Question_bank" title="Question bank documentation"/>
  - <Link url="https://docs.moodle.org/en/Quiz_activity" title="Quiz documentation"/>

  **Limitation:** It is an LMS first. National examination workflows, high-stakes candidate handling and specialised centre administration will need extensions or custom development.
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="ILIAS learning management test assessment interface" aspectRatio="5:4" maxWidth="104px"/> <box flex="1" gap={1}> **4. ILIAS**

  - Licence: GPL-3.0.
  - Functions: test and assessment, question pools, learning management and access controls.
  - Suitable for: universities and professional education.

  - Source: <Link url="https://github.com/ILIAS-eLearning/ILIAS" title="Repository"/>
  - <Link url="https://www.ilias.de/" title="Website"/>
  - <Link url="https://docu.ilias.de/" title="Documentation"/>
  - <Link url="https://github.com/ILIAS-eLearning/ILIAS/releases" title="Releases"/>

  **Limitation:** Relatively substantial application; requires familiarity with its architecture and installation procedures.
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="OpenOLAT online test assessment learning management screenshot" aspectRatio="5:4" maxWidth="104px"/> <box flex="1" gap={1}> **5. OpenOLAT**

  - Licence: Apache-2.0.
  - Language: Java.
  - Functions: assessments, question pools, learning management and REST integration.

  - Source: <Link url="https://github.com/OpenOLAT/OpenOLAT" title="Repository"/>
  - <Link url="https://www.openolat.com/" title="Website"/>
  - <Link url="https://docs.openolat.org/" title="Documentation"/>

  **Limitation:** Primarily a learning platform; customise the examination administration layer for national testing.
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="Chamilo learning management system quiz test dashboard" aspectRatio="5:4" maxWidth="104px"/> <box flex="1" gap={1}> **6. Chamilo**

  - Licence: GPL-3.0-or-later.
  - Functions: quizzes, question categories, assessment, course management and APIs.
  - Supports QTI and other educational content standards.

  - Source: <Link url="https://github.com/chamilo/chamilo-lms" title="Repository"/>
  - <Link url="https://chamilo.org/" title="Website"/>
  - <Link url="https://docs.chamilo.org/" title="Documentation"/>

  **Limitation:** Its education-oriented design may require substantial work to support large examination-centre operations. <Cite refs={["turn350290search0","turn350290search2","turn350290search4","turn350290search5","turn242506search1","turn242506search3"]}/>
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="Sakai learning management tests and quizzes screen" aspectRatio="5:4" maxWidth="104px"/> <box flex="1" gap={1}> **7. Sakai**

  - Licence: Educational Community License 2.0.
  - Language: Java.
  - Functions: university learning, assessments and tests.

  - Source: <Link url="https://github.com/sakaiproject/sakai" title="Repository"/>
  - <Link url="https://www.sakailms.org/" title="Website"/>
  - <Link url="https://sakaiproject.atlassian.net/wiki/" title="Documentation"/>

  **Limitation:** Better suited to university LMS deployments than a standalone national CBT engine.
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="Open edX online course assessment interface" aspectRatio="5:4" maxWidth="104px"/> <box flex="1" gap={1}> **8. Open edX**

  - Licence: AGPL-3.0 for the platform code, subject to component exceptions.
  - Functions: online learning, assessment, grading and course management.
  - Suitable for: large-scale institutional learning and assessment.

  - Source: <Link url="https://github.com/openedx/openedx-platform" title="Platform repository"/>
  - <Link url="https://github.com/openedx" title="All repositories"/>
  - <Link url="https://docs.openedx.org/" title="Documentation"/>

  **Limitation:** Complex infrastructure and deployment; assessment is part of a larger learning ecosystem.
</box>


</row> </box>

The repository and licence information is based on project documentation and source repositories. <Cite refs={["turn350290search4","turn350290search5","turn350290search7","turn350290search12","turn242506search1","turn242506search3","turn350290search0"]}/>

2.2 Other useful examination and quiz software

Project | Licence / status | Direct links
H5P | MIT for much of its software; component dependencies have separate licensing | <Link url="https://github.com/h5p" title="Source"/> · <Link url="https://h5p.org/documentation" title="Docs"/>
LimeSurvey | GPL-2.0-or-later | <Link url="https://github.com/LimeSurvey/LimeSurvey" title="Source"/> · <Link url="https://manual.limesurvey.org/" title="Docs"/>
Savsoft Quiz | Check exact edition and repository licence | <Link url="https://github.com/savsoftquiz" title="Organisation"/>
eFront | Commercial/community edition distinctions; verify licence | <Link url="https://www.efrontlearning.com/" title="Website"/>
QTI.js | MIT, historical project; verify current maintenance | <Link url="https://github.com/ansrivas/qti.js" title="Repository"/>
Jupyter nbgrader | BSD-3-Clause | <Link url="https://github.com/jupyter/nbgrader" title="Source"/> · <Link url="https://nbgrader.readthedocs.io/" title="Docs"/>

H5P is particularly helpful for interactive practice exercises, while nbgrader is relevant to programming and notebook-based assessments. <Cite refs={["turn158084search3","turn158084search13","turn158084search17","turn242506search4","turn158084search19"]}/>

3. Examination question-bank engines and assessment plugins

These repositories provide functionality that can be incorporated into a larger CBT application.

Resource | Function | Licence | Direct links
STACK | Mathematical assessment | GPL-3.0 | <Link url="https://github.com/maths/moodle-qtype_stack" title="Source"/>
CodeRunner | Automated programming questions | GPL family; check repository | <Link url="https://github.com/trampgeek/moodle-qtype_coderunner" title="Source"/>
H5P Question Set | Multiple-question interactive quizzes | MIT | <Link url="https://github.com/h5p/h5p-question-set" title="Source"/>
nbgrader | Programming assignments and grading | BSD-3-Clause | <Link url="https://github.com/jupyter/nbgrader" title="Source"/>
Moodle question bank | Question storage and management | GPL-3.0 | <Link url="https://github.com/moodle/moodle" title="Source"/>
OpenOLAT question pools | Reusable institutional questions | Apache-2.0 project | <Link url="https://github.com/OpenOLAT/OpenOLAT" title="Source"/>

Important: STACK comes with a substantial library of tested mathematical questions and supports randomised mathematical generation. Its sample questions and documentation have separate CC BY-SA licensing. <Cite refs={["turn158084search7","turn158084search12","turn158084search15"]}/>

For WAEC, JAMB and NECO, this functionality can support:

- Single-answer MCQs.
- Multiple-answer MCQs.
- True/false.
- Fill-in-the-gap.
- Matching.
- Essay and theory.
- Mathematics with LaTeX.
- Diagram-based questions.
- Audio-based English listening examinations.
- Practical examination questions.
- Computer programming assessments.

4. Nigerian examination resources and question archives

This section is especially important because the platform must support the structures and requirements of Nigerian examinations.

4.1 Official examination authorities

<box gap={3}> <row align=start gap={3}> <AsyncImage query="West African Examinations Council WAEC logo" aspectRatio="1:1" maxWidth="76px" fit="contain"/> <box flex="1" gap={1}> **<Entity value="WAEC" category="organization" disambig="West African Examinations Council"/>**

  - <Link url="https://www.waeconline.org.ng/" title="Official portal"/>
  - <Link url="https://www.waeconline.org.ng/e-learning/" title="Official e-Learning and examination resources"/>
  - <Link url="https://mockcbt.waec.org.ng/" title="CBT mock portal"/>
  - <Link url="https://mockcbt.waec.org.ng/cbtresources/help_books/waec_cbt_browser_installation_handbook.pdf" title="CBT Browser Installation Handbook (PDF)"/>

  The e-Learning portal provides subject-based materials and insights from previous examinations. The handbook documents a real WAEC CBT centre environment. <Cite refs={["turn579846search0","turn350290search120"]}/>
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="Joint Admissions and Matriculation Board JAMB logo" aspectRatio="1:1" maxWidth="76px" fit="contain"/> <box flex="1" gap={1}> **<Entity value="JAMB" category="organization" disambig="Joint Admissions and Matriculation Board of Nigeria"/>**

  - <Link url="https://www.jamb.gov.ng/" title="Official website"/>
  - <Link url="https://www.jamb.gov.ng/" title="UTME syllabus, brochure and official resources"/>
  - <Link url="https://www.jamb.gov.ng/PDFs/2024/RAPID_TEST_MULTILENT_JAMB_2024_CBT_Manual.pdf" title="JAMB CBT Manual (PDF)"/>
  - <Link url="https://www.jamb.gov.ng/" title="CBT centre guidelines and software downloads"/>

  The official site provides subject syllabuses, examination information, CBT centre guidelines and software resources. <Cite refs={["turn579846search2","turn350290search121"]}/>
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="National Examinations Council NECO Nigeria logo" aspectRatio="1:1" maxWidth="76px" fit="contain"/> <box flex="1" gap={1}> **<Entity value="NECO" category="organization" disambig="National Examinations Council of Nigeria"/>**

  - <Link url="https://neco.gov.ng/" title="Official website"/>
  - <Link url="https://neco.gov.ng/" title="CBT portal and examination resources"/>
  - <Link url="https://neco.gov.ng/" title="Downloads, forms and examination information"/>

  NECO provides an official CBT portal and examination resources. <Cite refs={["turn350290search11"]}/>
</box>


</row> </box>

4.2 Independent Nigerian past-question resources

These are useful for discovering question structures, subject coverage, candidate experiences and possible content partnerships. They are not official examination-board APIs or automatically reusable open datasets.

Resource | Coverage / usefulness | Link
MySchool | JAMB, WAEC, NECO, Post-UTME | <Link url="https://myschool.ng/" title="Website"/>
SmarTest | Nigerian past questions and practice | <Link url="https://smartest.ng/past-questions/" title="Question archive"/>
Skolra | WAEC, NECO, JAMB and timed practice | <Link url="https://skolra.ng/" title="Website"/>
Exampaper | WAEC, NECO, JAMB and aptitude tests | <Link url="https://www.exampaper.com.ng/" title="Website"/>
StudentFirst | WAEC, NECO, JAMB, JUPEB and IJMB | <Link url="https://studentfirst.ng/" title="Website"/>
PrimacyEbooks | Past questions by exam and subject | <Link url="https://primacyebooks.com/cbt" title="Question archive"/>
PassMark | Desktop practice software for Nigerian exams | <Link url="https://usepassmark.com/" title="Website"/>
ANYFREEBOOK | Curated past-question and PDF links | <Link url="https://anyfreebook.com/waec-jamb" title="Resource directory"/>

Some platforms report extensive question collections, but their claims about question numbers, answers and coverage should be independently checked. <Cite refs={["turn242506search8","turn158084search14","turn242506search0","turn242506search15","turn158084search20","turn242506search14","turn242506search11","turn579846search6"]}/>

4.3 Nigerian past-question API and data projects

- <Link url="https://github.com/croniesng/Sdashapi" title="Sdashapi – Nigerian Past Questions API repository"/> — claims to cover JAMB, WAEC, NECO, Post-UTME, universities and GSTs.
- <Link url="https://sdashapi.com/docs" title="Sdashapi API documentation"/> — check its endpoint coverage and current availability.
- <Link url="https://aloc.com.ng/docs/questions" title="ALOC Station Questions API"/> — documents historical and synthetic question sources.

The Sdashapi repository identifies its software licence as MIT but explicitly distinguishes software licensing from the intellectual property of examination questions. ALOC describes provenance metadata and separate historical and synthetic content. Neither should be treated as permission to redistribute examination content without a separate rights agreement. <Cite refs={["turn158084search8","turn158084search16"]}/>

4.4 University examination archives

For university and professional examination content, investigate:

- <Link url="https://core.ac.uk/" title="CORE"/> – aggregated open-access research.
- <Link url="https://www.base-search.net/" title="BASE"/> – academic repository search.
- <Link url="https://doaj.org/" title="Directory of Open Access Journals"/> – scholarly publications.
- <Link url="https://opendoar.ac.uk/" title="OpenDOAR"/> – institutional repository directory.
- <Link url="https://ndltd.org/" title="Networked Digital Library of Theses and Dissertations"/> – theses and dissertations.
- <Link url="https://zenodo.org/" title="Zenodo"/> – papers, research datasets and software.
- <Link url="https://scholar.google.com/" title="Google Scholar"/> – discover university examination and assessment research.

For Nigerian institutional material, investigate the repositories of:

- <Entity value="University of Lagos" category="organization"/> – <Link url="https://unilag.edu.ng/" title="Official website"/>.
- <Entity value="University of Ibadan" category="organization"/> – <Link url="https://www.ui.edu.ng/" title="Official website"/>.
- <Entity value="Obafemi Awolowo University" category="organization"/> – <Link url="https://oauife.edu.ng/" title="Official website"/>.
- <Entity value="University of Nigeria Nsukka" category="organization"/> – <Link url="https://www.unn.edu.ng/" title="Official website"/>.
- <Entity value="Ahmadu Bello University" category="organization"/> – <Link url="https://abu.edu.ng/" title="Official website"/>.

These are discovery starting points, not verified collections of downloadable examination papers. Request permission from the institution or lecturer before incorporating papers into a public question bank.

5. International question banks and MCQ datasets

These datasets are useful for building, testing and evaluating question-bank infrastructure. They are not substitutes for WAEC, JAMB or NECO curriculum content.

Dataset | Content | Licence / limitation | Direct access
AI2 ARC | 7,787 science MCQs | CC BY-SA 4.0 metadata; verify underlying content notices | <Link url="https://huggingface.co/datasets/allenai/ai2_arc" title="Download"/>
SciQ | 13,679 science questions | CC BY-NC 3.0; not suitable for unrestricted commercial reuse | <Link url="https://huggingface.co/datasets/allenai/sciq" title="Download"/>
MMLU | 57 academic subject benchmarks | MIT listed; verify underlying question provenance | <Link url="https://huggingface.co/datasets/cais/mmlu" title="Dataset"/>
OpenBookQA | Science questions and supporting facts | Apache 2.0 repository; verify source-content rights | <Link url="https://github.com/allenai/OpenBookQA" title="Repository"/>
Natural Questions | Real questions and annotated answers | CC BY-SA 3.0 dataset | <Link url="https://ai.google.com/research/NaturalQuestions/download" title="Download"/>
TriviaQA | Reading comprehension and trivia questions | Check dataset-specific licensing | <Link url="https://github.com/mandarjoshi90/triviaqa" title="Repository"/>
SQuAD | Reading comprehension questions | CC BY-SA 4.0 | <Link url="https://rajpurkar.github.io/SQuAD-explorer/" title="Dataset"/>
QuAC | Conversational question answering | Check original dataset terms | <Link url="https://quac.ai/" title="Dataset"/>
RACE | English reading comprehension examinations | Verify original content rights | <Link url="https://github.com/qizhex/RACE_AR_baselines" title="Repository"/>
PubMedQA | Biomedical research questions | Verify article and dataset reuse conditions | <Link url="https://pubmedqa.github.io/" title="Dataset"/>

The ARC dataset has multiple-choice science items; SciQ includes distractors and supporting text; MMLU spans many academic subjects. These are useful for question import, categorisation, difficulty analysis and testing automated assessment pipelines. <Cite refs={["turn579846search4","turn579846search14","turn579846search15","turn579846search8","turn579846search3","turn579846search18"]}/>

Additional question-bank discovery portals

- <Link url="https://huggingface.co/datasets" title="Hugging Face Datasets"/> – search for multiple-choice, education, science, mathematics and question-answering datasets.
- <Link url="https://www.kaggle.com/datasets" title="Kaggle Datasets"/> – search for student assessment and question datasets.
- <Link url="https://archive.ics.uci.edu/" title="UCI Machine Learning Repository"/> – education and student-performance datasets.
- <Link url="https://github.com/awesomedata/awesome-public-datasets" title="Awesome Public Datasets"/> – public dataset index.

Recommended practice: keep a dataset register recording title, source, author, licence, attribution, commercial-use permission, date acquired, version and permitted modifications.

6. Books, PDFs, textbooks and educational archives

6.1 Open textbooks

Resource | Subject areas | Licensing / access
<Link url="https://openstax.org/subjects" title="OpenStax"/> | Mathematics, biology, chemistry, physics, economics | CC BY-NC-SA 4.0 for textbooks
<Link url="https://oercommons.org/" title="OER Commons"/> | School and university education | Individual resource licences
<Link url="https://www.merlot.org/" title="MERLOT"/> | Academic and professional learning | Resource-specific
<Link url="https://open.umn.edu/opentextbooks" title="Open Textbook Library"/> | University textbooks | Individual licences
<Link url="https://pressbooks.directory/" title="Pressbooks Directory"/> | Academic and educational books | Individual licences
<Link url="https://www.gutenberg.org/" title="Project Gutenberg"/> | Public-domain books | Public-domain status varies by jurisdiction
<Link url="https://archive.org/details/texts" title="Internet Archive Texts"/> | Digitised books and documents | Rights vary; not all books are downloadable or reusable

OpenStax is useful for building original practice questions from subject content, but its CC BY-NC-SA licence restricts commercial use without separate permission. <Cite refs={["turn158084search0","turn158084search1"]}/>

6.2 Research and software archives

Archive | Contents | Link
Internet Archive | Digitised texts, books, websites and software | <Link url="https://archive.org/" title="Open archive"/>
Software Heritage | Preserved source-code history | <Link url="https://archive.softwareheritage.org/" title="Browse archive"/>
Zenodo | Papers, datasets, source-code deposits | <Link url="https://zenodo.org/" title="Research archive"/>
arXiv | Academic papers | <Link url="https://arxiv.org/" title="Research papers"/>
CORE | Open-access research | <Link url="https://core.ac.uk/" title="Research archive"/>
OpenDOAR | Institutional repository directory | <Link url="https://opendoar.ac.uk/" title="Repository directory"/>
DOAJ | Open-access journal directory | <Link url="https://doaj.org/" title="Journal archive"/>
Google Dataset Search | Discoverable datasets | <Link url="https://datasetsearch.research.google.com/" title="Search datasets"/>

6.3 Recommended CBT research papers

These are useful starting points for the theoretical and technical foundations of the platform.

- <Link url="https://arxiv.org/search/?query=computer-based+testing&searchtype=all" title="Computer-based testing research"/>.
- <Link url="https://scholar.google.com/scholar?q=computer+based+assessment+validity+reliability" title="Validity and reliability of computer-based assessment"/>.
- <Link url="https://scholar.google.com/scholar?q=computer+based+testing+in+Nigerian+universities" title="CBT in Nigerian universities"/>.
- <Link url="https://scholar.google.com/scholar?q=computer+adaptive+testing+item+response+theory" title="Computer adaptive testing and item response theory"/>.
- <Link url="https://scholar.google.com/scholar?q=assessment+item+bank+psychometrics" title="Question-bank psychometrics"/>.
- <Link url="https://research.google/pubs/natural-questions-a-benchmark-for-question-answering-research/" title="Natural Questions research paper"/>.
- <Link url="https://arxiv.org/abs/1803.05457" title="Think you have Solved Question Answering? Try ARC, the AI2 Reasoning Challenge"/>.

For a serious examination platform, research should cover item difficulty, discrimination, reliability, validity, standard setting and test equating—not only software functionality.

7. Assessment standards and interoperability specifications

This is one of the most important sections if the platform is expected to support different examination bodies and universities.

The platform should not depend on one proprietary question format. It should be able to import and export questions and examination results.

<box border radius="lg" padding={3} gap={3}> <row align=start gap={3}> <AsyncImage query="1EdTech QTI question test interoperability logo" aspectRatio="1:1" maxWidth="64px" fit="contain"/> <box flex="1" gap={1}> **QTI – Question and Test Interoperability**

  <badge color="success">Highest priority</badge>
  - Standard for exchanging questions, tests and assessment results.
  - Supports structured items, sections, scoring and feedback.
  - Useful for exchanging content with other examination platforms.

  <Link url="https://www.1edtech.org/standards/qti" title="QTI specifications and downloads"/>
  <Link url="https://www.imsglobal.org/spec/qti/v3p0/impl/" title="QTI 3 implementation guide"/>
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="1EdTech Learning Tools Interoperability LTI logo" aspectRatio="1:1" maxWidth="64px" fit="contain"/> <box flex="1" gap={1}> **LTI – Learning Tools Interoperability**

  Integrates external learning tools and assessment systems into university platforms.

  <Link url="https://www.1edtech.org/standards/lti" title="LTI documentation"/>
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="ADL xAPI experience API logo" aspectRatio="1:1" maxWidth="64px" fit="contain"/> <box flex="1" gap={1}> **xAPI – Experience API**

  Records learning and assessment activities, attempts and progress.

  <Link url="https://xapi.com/" title="xAPI documentation"/>
  <Link url="https://github.com/adlnet" title="ADL repositories"/>
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="SCORM e learning standards logo" aspectRatio="1:1" maxWidth="64px" fit="contain"/> <box flex="1" gap={1}> **SCORM**

  Supports the packaging and exchange of e-learning materials.

  <Link url="https://scorm.com/" title="SCORM documentation"/>
</box>


</row> <divider color="subtle"/> <row align=start gap={3}> <AsyncImage query="OpenAPI specification logo" aspectRatio="1:1" maxWidth="64px" fit="contain"/> <box flex="1" gap={1}> **OpenAPI**

  Documents REST APIs and allows developers to generate clients and integration documentation.

  <Link url="https://spec.openapis.org/oas/latest.html" title="Specification"/>
  <Link url="https://github.com/OAI/OpenAPI-Specification" title="GitHub"/>
</box>


</row> </box>

Question formats to implement

Format | Use
QTI 3.0 | Main interoperable question format
Moodle XML | Moodle question import/export
GIFT | Simple Moodle question import
Aiken | Basic MCQ import
CSV | Bulk question import
JSON | Internal application and API format
DOCX | Question authoring and import
PDF | Source material and printable examinations
LaTeX | Mathematical and scientific notation

QTI 3.0 is particularly valuable because it combines assessment interoperability with improved accessibility and support for adaptive assessment. <Cite refs={["turn350290search1","turn350290search10"]}/>

Recommended question-bank JSON structure

The following is an example of the kind of record your application should support:

json

{
  "id": "QST-000001",
  "exam_body": "JAMB",
  "exam_type": "UTME",
  "year": 2025,
  "subject": "Mathematics",
  "topic": "Algebra",
  "difficulty": "medium",
  "question_type": "single_choice",
  "question": "If 3x + 5 = 20, find x.",
  "options": [
    {"id": "A", "text": "3"},
    {"id": "B", "text": "5"},
    {"id": "C", "text": "7"},
    {"id": "D", "text": "15"}
  ],
  "correct_answer": ["B"],
  "explanation": "3x = 20 - 5; x = 15/3 = 5.",
  "marks": 1,
  "negative_marks": 0,
  "source_type": "original",
  "source_reference": null,
  "license": "CC-BY-4.0",
  "status": "approved"
}


This is a synthetic example, not an authentic JAMB examination question.

8. APIs and backend infrastructure

A complete CBT platform requires more than an examination engine. It needs a robust backend capable of managing candidates, questions, results, authentication and simultaneous examination sessions.

8.1 Backend frameworks

Technology | Purpose | Licence | Repository / docs
Laravel | PHP backend and APIs | MIT | <Link url="https://github.com/laravel/laravel" title="Source"/> · <Link url="https://laravel.com/docs" title="Docs"/>
Django | Python backend and administration | BSD-3-Clause | <Link url="https://github.com/django/django" title="Source"/> · <Link url="https://docs.djangoproject.com/" title="Docs"/>
FastAPI | High-performance Python APIs | MIT | <Link url="https://github.com/fastapi/fastapi" title="Source"/> · <Link url="https://fastapi.tiangolo.com/" title="Docs"/>
NestJS | TypeScript backend architecture | MIT | <Link url="https://github.com/nestjs/nest" title="Source"/> · <Link url="https://docs.nestjs.com/" title="Docs"/>
Express.js | Node.js API development | MIT | <Link url="https://github.com/expressjs/express" title="Source"/> · <Link url="https://expressjs.com/" title="Docs"/>
Spring Boot | Java enterprise backend | Apache-2.0 | <Link url="https://github.com/spring-projects/spring-boot" title="Source"/> · <Link url="https://docs.spring.io/spring-boot/" title="Docs"/>

8.2 Databases and storage

Technology | Application | Licence | Link
PostgreSQL | Main examination database | PostgreSQL Licence | <Link url="https://www.postgresql.org/" title="Website"/>
MySQL | Relational database | GPL / commercial alternatives | <Link url="https://www.mysql.com/" title="Website"/>
MariaDB | Relational database | GPL-2.0 | <Link url="https://mariadb.org/" title="Website"/>
Redis | Session and caching infrastructure | RSALv2/SSPLv1 or AGPLv3 for newer releases; version-dependent | <Link url="https://redis.io/" title="Website"/>
MinIO | Object storage | AGPL-3.0 for community server | <Link url="https://github.com/minio/minio" title="Repository"/>
OpenSearch | Search and analytics | Apache-2.0 | <Link url="https://github.com/opensearch-project/OpenSearch" title="Repository"/>
ClickHouse | Large-scale analytics | Apache-2.0 | <Link url="https://github.com/ClickHouse/ClickHouse" title="Repository"/>

For a new platform, PostgreSQL is a strong default for examination records, question banks and results. Redis can be added for short-lived session state, caching and coordination.

8.3 Authentication and identity

Project | Function | Licence | Link
Keycloak | Identity management, SSO and MFA | Apache-2.0 | <Link url="https://github.com/keycloak/keycloak" title="Source"/>
Authentik | Identity provider | MIT | <Link url="https://github.com/goauthentik/authentik" title="Source"/>
Zitadel | Identity and access management | AGPL-3.0 | <Link url="https://github.com/zitadel/zitadel" title="Source"/>
Ory | Authentication and identity components | Apache-2.0 for relevant repositories; verify each | <Link url="https://github.com/ory" title="Organisation"/>

These tools can help manage different user categories:

- Super administrator.
- Examination-body administrator.
- School administrator.
- Centre administrator.
- Examination officer.
- Invigilator.
- Question author.
- Question reviewer.
- Candidate.

8.4 Frontend and user-interface repositories

Project | Use | Licence | Link
React | Candidate and administration interfaces | MIT | <Link url="https://github.com/facebook/react" title="Source"/>
Next.js | Full-stack web application | MIT | <Link url="https://github.com/vercel/next.js" title="Source"/>
Vue.js | Frontend application | MIT | <Link url="https://github.com/vuejs/core" title="Source"/>
Angular | Enterprise frontend | MIT | <Link url="https://github.com/angular/angular" title="Source"/>
Tailwind CSS | Interface styling | MIT | <Link url="https://github.com/tailwindlabs/tailwindcss" title="Source"/>
Bootstrap | Responsive UI | MIT | <Link url="https://github.com/twbs/bootstrap" title="Source"/>
MathJax | Mathematical notation | Apache-2.0 | <Link url="https://github.com/mathjax/MathJax" title="Source"/>
KaTeX | Fast mathematics rendering | MIT | <Link url="https://github.com/KaTeX/KaTeX" title="Source"/>

8.5 API integrations

Your platform should expose APIs for:

API group | Example endpoints
Candidate API | Registration, login, profile and eligibility
Examination API | Exam creation, scheduling and instructions
Question API | Search, import, review and approval
Session API | Start, resume, autosave and submit
Answer API | Save, update and retrieve responses
Results API | Scores, grading, transcripts and reports
Centre API | Centre management, devices and sessions
Identity API | Authentication and role management
Audit API | Event recording and examination history
Integration API | LMS, university and third-party connections

A critical design principle: candidates should never receive correct-answer fields, marking keys or unreleased examination content through the delivery API.

8.6 Nigeria and Africa education datasets

These are not examination question banks, but they are useful for designing the administrative and analytical parts of the system.

Dataset | Use | Link
UNESCO Institute for Statistics | Education statistics and country indicators | <Link url="https://uis.unesco.org/" title="UIS"/>
World Bank Education Data | School and education indicators | <Link url="https://datatopics.worldbank.org/education/" title="Data"/>
World Bank API | Demographic and education indicators | <Link url="https://api.worldbank.org/" title="API"/>
Nigeria National Bureau of Statistics | Population and education-related statistics | <Link url="https://www.nigerianstat.gov.ng/" title="NBS"/>
UNESCO UIS API | Education data integration | <Link url="https://api.uis.unesco.org/" title="API"/>

The World Bank's UIS catalogue includes downloadable education data and API-related documentation, although the dataset licence is CC BY-NC-SA 4.0. <Cite refs={["turn158084search2"]}/>

9. Offline CBT and examination-centre infrastructure

This is a major requirement for Nigeria and other regions where internet reliability varies between examination centres.

I recommend building an offline-capable examination client rather than making every candidate depend on a continuous connection to a central server.

Relevant open-source projects

Project | Function | Link
Safe Exam Browser | Controlled examination browser | <Link url="https://github.com/SafeExamBrowser/seb" title="Source"/>
Electron | Desktop CBT application | <Link url="https://github.com/electron/electron" title="Source"/>
Tauri | Lightweight desktop application | <Link url="https://github.com/tauri-apps/tauri" title="Source"/>
PouchDB | Local database and synchronisation | <Link url="https://github.com/pouchdb/pouchdb" title="Source"/>
CouchDB | Replication and synchronisation | <Link url="https://github.com/apache/couchdb" title="Source"/>
RxDB | Local-first application database | <Link url="https://github.com/pubkey/rxdb" title="Source"/>
SQLite | Embedded local database | <Link url="https://sqlite.org/" title="Website"/>
Service Workers | Browser offline capabilities | <Link url="https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API" title="Documentation"/>

Proposed examination-centre architecture

<box border radius="lg" padding={3} gap={2}> <box background="rgba(59,130,246,0.10)" radius="md" padding={3} align="center"> **Central examination server**

<text size="xs" color="secondary">Examination schedules · Encrypted question packages · Authorisation · Results</text>


</box> <box align="center"> <icon name="arrow-down-up" color="secondary" size="lg"/> <text size="xs" color="secondary">Controlled synchronisation</text> </box> <box background="rgba(16,185,129,0.09)" radius="md" padding={3} align="center"> **Local centre server**

<text size="xs" color="secondary">Approved exams · Candidate sessions · Local data storage · Sync queue</text>


</box> <box align="center"> <icon name="arrow-down" color="secondary" size="lg"/> </box> <grid columns={2} gap={2}> {#each ["Candidate PC 01","Candidate PC 02","Candidate PC 03","Candidate PC 04"] as x} <grid-item> <box border radius="md" padding={2} align="center" gap={1}> <icon name="monitor" color="secondary" size="lg"/> **{x}** <text color="secondary" size="xs">Local CBT client</text> </box> </grid-item> {/each} </grid> <caption color="secondary">Illustrative architecture. Candidate devices receive only their authorised exam package and submit signed, auditable response records.</caption> </box>

Offline functionality checklist

- Preload authorised examination packages.
- Verify package integrity and authenticity.
- Support local examination sessions.
- Save answers locally as well as to the centre server.
- Maintain reliable time synchronisation.
- Record interruptions and recoverable failures.
- Synchronise completed submissions.
- Detect duplicate or conflicting submissions.
- Retain a tamper-evident audit history.

An offline-first system must also have a well-defined recovery policy. A candidate should not lose answers because a browser closes or an internet connection fails.

Safe Exam Browser is relevant for controlled examination environments, but its licence and compatibility should be checked against the exact release you deploy. <Cite refs={["turn158084search9","turn350290search120"]}/>

10. Examination security, integrity and quality assurance

For WAEC, JAMB, NECO and professional examinations, security must be part of the architecture from the beginning.

10.1 Security repositories

Project / standard | Function | Link
OWASP ASVS | Application security requirements | <Link url="https://owasp.org/www-project-application-security-verification-standard/" title="Documentation"/>
OWASP Top 10 | Common web application security risks | <Link url="https://owasp.org/www-project-top-ten/" title="Documentation"/>
OWASP ZAP | Application security testing | <Link url="https://github.com/zaproxy/zaproxy" title="Source"/>
Trivy | Vulnerability and dependency scanning | <Link url="https://github.com/aquasecurity/trivy" title="Source"/>
Keycloak | Authentication and access management | <Link url="https://github.com/keycloak/keycloak" title="Source"/>
HashiCorp Vault | Secrets management | <Link url="https://github.com/hashicorp/vault" title="Source"/>
OpenTelemetry | Monitoring and tracing | <Link url="https://github.com/open-telemetry" title="Source"/>
Prometheus | Monitoring and metrics | <Link url="https://github.com/prometheus/prometheus" title="Source"/>
Grafana | Monitoring dashboards | <Link url="https://github.com/grafana/grafana" title="Source"/>

10.2 Security requirements

Your platform should support:

- Strong authentication and role-based access control.
- Encryption in transit and at rest.
- Secure question-bank storage.
- Separation of question authors, reviewers and approvers.
- Controlled examination publication.
- Server-side answer validation and marking.
- Tamper-evident audit trails.
- Backup and disaster recovery.
- Candidate session recovery.
- Examination incident reporting.
- Protection against unauthorised access and data leakage.

10.3 Nigerian regulatory and legal resources

Resource | Relevance | Link
Nigeria Data Protection Commission | Candidate personal data and privacy | <Link url="https://ndpc.gov.ng/" title="NDPC"/>
Nigeria Data Protection Act 2023 | Data protection legislation | <Link url="https://ndpc.gov.ng/" title="Official resources"/>
NITDA | Digital governance and IT policy | <Link url="https://nitda.gov.ng/" title="NITDA"/>
NCC | Telecommunications and connectivity considerations | <Link url="https://www.ncc.gov.ng/" title="NCC"/>
WAEC | Examination authority requirements | <Link url="https://www.waeconline.org.ng/" title="WAEC"/>
JAMB | CBT centre and examination requirements | <Link url="https://www.jamb.gov.ng/" title="JAMB"/>
NECO | Examination requirements | <Link url="https://neco.gov.ng/" title="NECO"/>

For any commercial deployment, obtain appropriate legal advice on privacy, copyright, examination-body approvals, software licences and the handling of minors' data.

11. Professional examination and certification support

The system should be designed to accommodate more than school-leaving examinations.

It should support different examination models, including professional licensing, university admissions, institutional examinations and continuing professional development.

Potential examination categories include:

Category | Example organisations
School-leaving examinations | WAEC, NECO
University admission | JAMB, university post-UTME
University examinations | Universities and polytechnics
Professional accounting | ICAN, ACCA, ANAN
Information technology | CompTIA, Cisco, AWS
Project management | PMI
Healthcare | Nursing and medical regulatory examination bodies
Law | Nigerian Bar and other professional legal assessments
Language certification | IELTS, TOEFL, Cambridge English
International admissions | GRE, GMAT, SAT

Useful documentation:

- <Link url="https://www.accaglobal.com/" title="ACCA"/>
- <Link url="https://icanig.org/" title="ICAN"/>
- <Link url="https://www.anang.org/" title="ANAN"/>
- <Link url="https://www.comptia.org/" title="CompTIA"/>
- <Link url="https://www.cisco.com/" title="Cisco"/>
- <Link url="https://aws.amazon.com/certification/" title="AWS Certifications"/>
- <Link url="https://www.pmi.org/certifications" title="PMI Certifications"/>
- <Link url="https://www.ets.org/gre.html" title="GRE"/>
- <Link url="https://www.mba.com/exams/gmat" title="GMAT"/>

These organisations' examinations, questions, logos and certification materials are not automatically available for reuse. Use their published syllabuses and publicly authorised resources, or obtain content licences.

12. Proposed database architecture

For a full-scale CBT platform, I recommend PostgreSQL as the main database.

The following is a suggested initial entity structure.

<box border radius="lg" padding={3} gap={3}> **Core database modules**

<box gap={1}> <badge color="info">Organisation management</badge> `organisations`

`examination_bodies`

`schools`

`examination_centres`

`users`

`roles`

`permissions`


</box> <divider color="subtle"/> <box gap={1}> <badge color="info">Academic structure</badge> `examinations`

`exam_sessions`

`subjects`

`syllabuses`

`topics`

`question_categories`


</box> <divider color="subtle"/> <box gap={1}> <badge color="info">Question bank</badge> `questions`

`question_options`

`question_media`

`question_versions`

`question_sources`

`question_licences`

`question_reviews`

`question_tags`


</box> <divider color="subtle"/> <box gap={1}> <badge color="info">Examination delivery</badge> `candidates`

`candidate_registrations`

`exam_blueprints`

`exam_sections`

`exam_assignments`

`exam_sessions`

`candidate_responses`

`response_events`


</box> <divider color="subtle"/> <box gap={1}> <badge color="info">Marking and reporting</badge> `marking_schemes`

`grading_scales`

`results`

`result_components`

`certificates`

`transcripts`

`result_appeals`


</box> <divider color="subtle"/> <box gap={1}> <badge color="info">Operations and auditing</badge> `devices`

`centre_servers`

`sync_jobs`

`audit_logs`

`incident_reports`

`backups`

`system_settings`


</box> </box>

Essential design decisions

1. Each question should have a permanent ID and a version history.
2. Questions must retain their original source and licence information.
3. Examination blueprints should specify the subject, topic distribution, marks and difficulty distribution.
4. Candidate answers should be stored independently from examination questions.
5. Submitted examination responses should be immutable, with corrections recorded as separate events.
6. Results should preserve the marking scheme and grading-rule version used.
7. Every examination should be associated with a specific approved question-set version.

This will make the platform much easier to audit, maintain and extend.

13. Recommended technology stack

Here is the combination I would shortlist for a new development project.

<box border radius="lg" padding={3} gap={3}> <row align=center justify="between"> **Proposed technology stack** <badge color="success">Recommended</badge> </row> | Component | Technology | |---|---| | Web frontend | React / Next.js | | Desktop CBT | Electron or Tauri | | Backend API | Laravel or NestJS | | Database | PostgreSQL | | Cache | Redis | | Authentication | Keycloak | | Question format | QTI 3 + internal JSON | | Mathematical rendering | MathJax | | File storage | S3-compatible storage | | Offline storage | SQLite | | Monitoring | Prometheus + Grafana | | Application packaging | Docker | | Security testing | OWASP ZAP | | Assessment integration | Moodle / TAO | </box>

Two possible development approaches:

- Approach A – Moodle-based: Start with Moodle, extend the examination engine, customise the administration dashboard and integrate offline functionality.
- Approach B – Custom platform: Build a dedicated multi-tenant examination platform using a modern backend and frontend, borrowing assessment components and interoperability standards from established projects.

My preference for a long-term national or multi-institution platform would be Approach B if you need full ownership of the examination workflows. Approach A is likely faster and less expensive for an initial institutional deployment.

14. Implementation roadmap

A practical development sequence would look like this:

<list connector="solid" marker="number" gap={3}> <list-item> **Phase 1 – Research and requirements**

- Analyse WAEC, JAMB and NECO examination workflows.
- Examine existing open-source CBT applications.
- Establish content licensing and data requirements.
- Define the platform's functional requirements.


</list-item> <list-item> **Phase 2 – Core application**

- User and organisation management.
- Candidate registration.
- Examination creation and scheduling.
- Subject and syllabus management.
- Question-bank administration.


</list-item> <list-item> **Phase 3 – Examination engine**

- Timed examination sessions.
- Question navigation.
- Answer saving.
- Randomisation.
- Examination submission.
- Automatic marking.


</list-item> <list-item> **Phase 4 – Advanced assessment**

- Theory and essay questions.
- Mathematical questions.
- Images, diagrams and audio.
- Negative marking.
- Advanced grading and analytics.
- Question quality analysis.


</list-item> <list-item> **Phase 5 – Centre management and offline delivery**

- Desktop examination client.
- Local centre server.
- Offline synchronisation.
- Device management.
- Examination incident handling.


</list-item> <list-item> **Phase 6 – Security and quality assurance**

- Security assessments.
- Load testing.
- Data protection.
- Backup and recovery testing.
- Examination simulation.


</list-item> <list-item> **Phase 7 – Pilot and deployment**

- Pilot with selected schools or institutions.
- Validate examination results.
- Test candidate and administrator workflows.
- Review performance and operational readiness.
- Expand gradually.


</list-item> </list>

15. Open-source licence and content-use register

This is an important distinction: open-source software does not mean its associated examination questions, books, logos and datasets are also open-source.

Licence | General implication | Commercial use
MIT | Permissive software licence | Generally allowed
Apache-2.0 | Permissive with patent provisions | Generally allowed
GPL-3.0 | Copyleft software licence | Allowed subject to obligations
AGPL-3.0 | Network-use copyleft requirements | Allowed subject to obligations
BSD-3-Clause | Permissive software licence | Generally allowed
ECL-2.0 | Educational Community Licence | Generally allowed subject to terms
CC BY-4.0 | Attribution required | Generally allowed
CC BY-SA-4.0 | Attribution and share-alike | Generally allowed
CC BY-NC-4.0 | Non-commercial restriction | Not for unrestricted commercial use
CC BY-NC-SA-4.0 | Non-commercial and share-alike | Not for unrestricted commercial use
Public domain | No copyright restrictions where validly established | Generally allowed

Before adopting any repository:

- Check its root LICENSE file.
- Check individual dependencies.
- Check bundled sample questions.
- Check images, fonts and other media.
- Check whether the project has additional commercial editions.
- Preserve copyright and attribution notices.
- Obtain legal review for AGPL/GPL integration decisions.

OpenStax is an important example: its textbooks are openly accessible but generally carry a non-commercial restriction. <Cite refs={["turn158084search0","turn158084search3","turn350290search2","turn350290search4","turn242506search13"]}/>

16. Master download and repository index

Here is a consolidated list to bookmark for the actual research and development process.

{@body const resources = [ ["TCExam","https://github.com/tecnickcom/tcexam","CBT engine","AGPL"], ["TAO","https://github.com/oat-sa/tao","Assessment engine","AGPL"], ["Moodle","https://github.com/moodle/moodle","LMS and CBT","GPL"], ["ILIAS","https://github.com/ILIAS-eLearning/ILIAS","LMS and CBT","GPL"], ["OpenOLAT","https://github.com/OpenOLAT/OpenOLAT","LMS and CBT","Apache"], ["Chamilo","https://github.com/chamilo/chamilo-lms","LMS and CBT","GPL"], ["Sakai","https://github.com/sakaiproject/sakai","University LMS","ECL"], ["Open edX","https://github.com/openedx/openedx-platform","Learning and assessment","AGPL"], ["H5P","https://github.com/h5p","Interactive questions","MIT / mixed"], ["STACK","https://github.com/maths/moodle-qtype_stack","Mathematical assessment","GPL"], ["CodeRunner","https://github.com/trampgeek/moodle-qtype_coderunner","Programming assessment","GPL"], ["nbgrader","https://github.com/jupyter/nbgrader","Automated grading","BSD"], ["Safe Exam Browser","https://github.com/SafeExamBrowser/seb","Exam browser","MPL"], ["QTI standards","https://www.1edtech.org/standards/qti","Question interoperability","Specification"], ["AI2 ARC","https://huggingface.co/datasets/allenai/ai2_arc","MCQ dataset","CC BY-SA"], ["SciQ","https://huggingface.co/datasets/allenai/sciq","Science questions","CC BY-NC"], ["MMLU","https://huggingface.co/datasets/cais/mmlu","Academic MCQs","Check dataset card"], ["OpenBookQA","https://github.com/allenai/OpenBookQA","Science questions","Apache code"], ["Sdashapi","https://github.com/croniesng/Sdashapi","Nigerian question API","MIT code"], ["OpenStax","https://openstax.org/","Textbooks","CC BY-NC-SA"], ["OER Commons","https://www.oercommons.org/","Open educational materials","Mixed"], ["Internet Archive","https://archive.org/","Digital archive","Mixed"], ["Zenodo","https://zenodo.org/","Research archive","Per-deposit"], ["Software Heritage","https://archive.softwareheritage.org/","Source-code archive","Per-project"], ["JAMB","https://www.jamb.gov.ng/","Official examination resources","Authority-owned content"], ["WAEC","https://www.waeconline.org.ng/","Official examination resources","Authority-owned content"], ["NECO","https://neco.gov.ng/","Official examination resources","Authority-owned content"] ]} {@body const [filter,setFilter] = DIL.useState("All")} {@body const [search,setSearch] = DIL.useState("")} {@body const categories = ["All","CBT software","Question engines","Datasets","Archives","Nigerian resources"]} {@body const matches = resources.filter(r => (filter==="All" || (filter==="CBT software" && ["CBT engine","Assessment engine","LMS and CBT","University LMS","Learning and assessment","Exam browser"].includes(r[2])) || (filter==="Question engines" && ["Interactive questions","Mathematical assessment","Programming assessment","Automated grading","Question interoperability"].includes(r[2])) || (filter==="Datasets" && ["MCQ dataset","Science questions","Academic MCQs","Science questions","Nigerian question API"].includes(r[2])) || (filter==="Archives" && ["Textbooks","Open educational materials","Digital archive","Research archive","Source-code archive"].includes(r[2])) || (filter==="Nigerian resources" && ["Official examination resources","Nigerian question API"].includes(r[2]))) && r[0].toLowerCase().includes(search.toLowerCase()))} <box border radius="lg" padding={3} gap={3}>

<title size="lg">Resource library</title> <title size="2xl" color="default" tabularNums>{matches.length} <text color="secondary" size="sm" weight="normal">resources</text></title> <input value={search} onChange={setSearch} placeholder="Search resources..."/> <row wrap="wrap" gap={1}> {#each categories as c} <button size="sm" color={filter===c?"primary":"secondary"} variant={filter===c?"solid":"outline"} onClick={()=>setFilter(c)}>{c}</button> {/each} </row> <divider color="subtle"/> {#each matches as r} <row align=center gap={2}> <box flex="1" gap={0}> **{r[0]}** <text size="xs" color="secondary">{r[2]} · {r[3]}</text> </box> <button size="sm" variant="outline" color="secondary" onClick={()=>GenUI.openUrl(r[1])}>Open <icon name="external-link" size="xs"/></button> </row> <divider color="subtle"/> {/each} {#if matches.length===0} <text color="secondary" textAlign="center">No matching resources.</text> {/if} <button block variant="outline" color="secondary" onClick={()=>GenUI.copy(matches.map(r=>r.join(" | ")).join("\n"))}> <icon name="copy" size="xs"/> Copy filtered resource list </button> </box>

17. Final recommendations

For your intended platform, I would shortlist the following five resources for an initial technical investigation:

<box border radius="lg" padding={3} gap={3}> <row align=center justify="between"> **Priority research shortlist** <badge color="success">Top 5</badge> </row> <row align=center gap={2}> <title color="default" size="xl" tabularNums>01</title> <box flex="1" gap={0}> **TCExam** <text color="secondary" size="xs">Study its dedicated examination architecture.</text> <Link url="https://github.com/tecnickcom/tcexam" title="Source code"/> </box> </row> <divider color="subtle"/> <row align=center gap={2}> <title color="default" size="xl" tabularNums>02</title> <box flex="1" gap={0}> **Moodle** <text color="secondary" size="xs">Study question banks, grading and APIs.</text> <Link url="https://github.com/moodle/moodle" title="Source code"/> </box> </row> <divider color="subtle"/> <row align=center gap={2}> <title color="default" size="xl" tabularNums>03</title> <box flex="1" gap={0}> **TAO** <text color="secondary" size="xs">Study formal assessment delivery and QTI.</text> <Link url="https://github.com/oat-sa/tao" title="Source code"/> </box> </row> <divider color="subtle"/> <row align=center gap={2}> <title color="default" size="xl" tabularNums>04</title> <box flex="1" gap={0}> **Safe Exam Browser** <text color="secondary" size="xs">Study controlled examination environments.</text> <Link url="https://github.com/SafeExamBrowser/seb" title="Source code"/> </box> </row> <divider color="subtle"/> <row align=center gap={2}> <title color="default" size="xl" tabularNums>05</title> <box flex="1" gap={0}> **QTI 3.0** <text color="secondary" size="xs">Establish a reusable question-bank interchange standard.</text> <Link url="https://www.1edtech.org/standards/qti" title="Specifications"/> </box> </row> </box>

18. What I would build from this research

I would organise the complete platform into four major products:

1. CBT Core: the examination engine, question bank, candidate portal, marking engine and results.
2. CBT Administration: examination bodies, schools, centres, invigilators, registrations and scheduling.
3. CBT Content Hub: question repositories, subject syllabuses, past-question imports, content licensing and authoring.
4. CBT Centre Client: desktop application, local centre server, offline examinations and synchronisation.

This separation gives you a platform that can serve individual schools, universities, professional bodies and eventually large examination organisations without having to rebuild its foundations.

One important boundary: building a practice platform or institutional CBT system is different from becoming an authorised examination delivery provider for WAEC, JAMB or NECO. Official examination delivery requires the relevant body's approval and compliance with its technical and operational requirements.

The most useful next deliverable would be a full CBT platform technical blueprint containing the complete module specifications, database ER diagram, API endpoint definitions, repository integration plan, system architecture, development folder structure and phased implementation plan.
