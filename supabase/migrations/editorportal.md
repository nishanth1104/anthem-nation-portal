1. PRD — Editor Portal (Anthem Agency)

Product Name

Editor Portal (Internal)

Purpose

Provide editors with a focused execution environment to:
	•	manage tasks
	•	access project assets
	•	submit deliverables
	•	deploy structured communications (email + Discord)
	•	reduce meetings and ambiguity
	•	keep the production pipeline moving without admin intervention

This portal is not a creative tool.
It is a production control surface.

⸻

Primary Users
	•	Editors (core)
	•	QA (secondary, read/write in QC context)
	•	Admin (read-only or override)

⸻

Core Principles
	•	No freeform chat
	•	Communication = deployable commands
	•	One source of truth for tasks and assets
	•	Editor sees only what they are responsible for
	•	Visual parity with Admin Portal, functional asymmetry

⸻

Functional Scope (MVP)

Included
	•	Task Manager
	•	Project Workspace (editor-scoped)
	•	Asset & Deliverable management
	•	Notes (read/write)
	•	Communication deployment (email + Discord)
	•	Notification inbox (events, not chat)

Explicitly Excluded (for now)
	•	Client chat
	•	Inline commenting on video frames
	•	Kanban-only workflows
	•	Creative editing tools

⸻

Success Metrics
	•	Fewer meetings per project
	•	Faster task completion time
	•	Reduced admin intervention
	•	Clear audit trail of actions
	•	No editor confusion about “what’s next”

⸻

Non-Goals
	•	Replace email or Discord
	•	Become a project management SaaS
	•	Optimize for discovery or exploration

⸻

2. Editor Portal — Functional Breakdown

A. Editor Dashboard (Default View)

Purpose: “What do I work on right now?”

Features
	•	My Queue (assigned tasks)
	•	Overdue tasks
	•	Due soon
	•	Blocked
	•	Needs revision
	•	Ready for QC

Actions
	•	Start work
	•	Mark done
	•	Block (requires reason)
	•	Request clarification (Discord)
	•	Submit for QC

⸻

B. Task Manager

Purpose: Execution tracking.

Task Attributes
	•	title
	•	project
	•	due date
	•	priority
	•	status
	•	labels
	•	linked assets
	•	linked notes

Status Enum
	•	To Do
	•	In Progress
	•	Blocked
	•	Needs Review
	•	Done

Labels (multi-select)
	•	Urgent
	•	Audio Fix
	•	Captions
	•	Branding
	•	Re-cut
	•	Export Issue

⸻

C. Project Workspace (Editor View)

Each project opens a controlled workspace.

Tabs
	1.	Overview
	•	Project brief
	•	Instructions
	•	Deadlines
	•	Step indicator (Editing / QC / Delivery)
	2.	Assets
	•	Uploads
	•	External links
	•	Version history
	3.	Notes
	•	All notes
	•	Step-scoped (Editing, QC)
	•	Timestamped
	4.	Deliverables
	•	Clips / exports
	•	Status: Pending / Ready / Rejected / Approved
	•	Submit to QC
	5.	Messages (Deploy Log)
	•	Read-only view of deployed communications
	•	Who sent what, when, via which channel

⸻

D. Communication Layer (Critical)

Architecture:
Communication is not conversational, it is transactional.

Channels
	•	Email (clients, formal)
	•	Discord (internal execution)

Request Types
	•	Meeting Request
	•	Content Request
	•	Media Request
	•	Asset Request
	•	Time Request
	•	Clarification Request (internal)

Each request:
	•	Uses a template
	•	Auto-fills context
	•	Sends in one click
	•	Creates a log entry
	•	Triggers notifications

⸻

E. Inbox / Notifications

Purpose: “What just happened that affects my work?”

Notification Types
	•	Task assigned
	•	Revision requested
	•	QC rejection
	•	Mention
	•	Admin note
	•	Client feedback (relayed)

Each notification deep-links to:
	•	project
	•	task
	•	clip
	•	QC step

⸻

3. Interconnection with Anthem Agency Pipeline (Markdown Spec)

Below is exactly how this plugs into your existing pipeline.

⸻

Anthem Agency Pipeline Integration

Global Pipeline Stages
	1.	Ingestion
	2.	Editing
	3.	Quality Control
	4.	Delivery
	5.	Distribution

⸻

Editor Portal Positioning

The Editor Portal owns Stage 2 (Editing)
It interfaces with Stages 1, 3, and 4 but does not control them.
Ingestion
  └── creates Project
      └── assigns Editor
          └── Editor Portal activates

Editor Portal
  ├── pulls Project + Tasks
  ├── receives Assets
  ├── produces Deliverables
  ├── deploys Communications
  └── submits to QC

Quality Control
  ├── reviews Deliverables
  ├── flags / rejects / approves
  └── sends results back to Editor Portal

Delivery
  └── receives Approved Deliverables

Distribution
  └── downstream only (read-only for Editor)
  Editor Portal
  ├── Deploys Email → Client
  ├── Deploys Discord → Internal
  └── Logs all communications

Admin Portal
  ├── Sees same Communication Logs
  └── Can re-deploy or escalate

  Authority Boundaries
  Action

Implementation Pattern
	•	/admin/* → Admin Portal
	•	/editor/* → Editor Portal
	•	/qa/* (optional later)

Why this matters
	•	One deployment
	•	One auth system
	•	Shared state
	•	No CORS nonsense
	•	No duplicated services

When you would use a new port
	•	Separate microservice
	•	External-facing tool
	•	Third-party embed
	•	High-security isolation

This is none of those.

Same app, same port, role-gated routes.
