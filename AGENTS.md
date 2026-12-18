# Language

Use English for all project work, including agent instructions, prompts, handoffs, configuration, code, comments, tests, commits, documentation, and all backlog content. Use Russian only for direct communication with the user and user-facing UI text.

# Design principle

Players talk around the same table or over an external voice call. Both scenarios must work without a shared display or a shared local network. Favor features that make matches easier to organize and let players spend less time looking at their devices. Before automating communication, identify the problem it solves for players.

# Collaboration

- The user decides on architecture, the technology stack, product scope, design, significant UX changes, and priorities. Before adding or replacing technologies, libraries, or tools in the stack, propose options and wait for the user to confirm a choice or suggest an alternative. Do not seek approval again for decisions already made.
- Keep discussions concise. Explain the concept and its impact on the user. When a choice is needed, offer options and a recommendation. Provide technical details on request.
- Within agreed decisions, handle implementation, code structure, contracts, storage, error handling, edge cases, testing, and documentation independently. Bring any detail that changes the architecture or user flow back to the user for discussion.
- Respect the agreed phase of work. During research and design, wait for the user's direction before implementing the application.

# Delegation

- Determine the primary task from the user's goal for the current phase. During project discussions, the primary agent leads the conversation, compares options, and verifies results. Delegate the work of building an approved prototype for that discussion. When the goal is to implement the UI, building it is the primary task.
- By default, delegate substantial supporting work when its outcome can be defined and verified independently. Handle it yourself when the task is brief, the edits are tightly coupled, transferring context would take longer than doing the work, or delegation is unavailable.
- Specify the goal, scope, agreed decisions, and verification criteria in each handoff. Avoid overlapping edits by parallel agents. Subagents must follow project rules and may only delegate further when explicitly instructed.
- The primary agent remains responsible for user approvals, verification, and integration. Delegation does not expand the agreed scope.

# Review and refactoring

- Run relevant checks and review your own diff. Self-review is sufficient for trivial edits such as fixing a typo. For all other changes, ask a fresh agent who did not implement them to review the task, acceptance criteria, project rules and diff against the task's base. Use two independent reviewers with distinct focuses for changes affecting SDK contracts or the behavior of authentication, permissions or transactions. Verify UI changes in a browser.
- Validate findings against the requirements. Resolve confirmed critical and major issues before user review, rerun affected checks and have the reviewer verify the fixes. Weigh minor issues and suggestions against their cost. Record worthwhile deferred work in the backlog. Summarize checks, fixes and remaining risks for the user.
- Handle local cleanup within the current task. You may refactor a module independently in a separate task and branch when there is a concrete benefit. Preserve observable behavior and public contracts, and have an independent reviewer verify that they still hold.
- Obtain user approval before architectural refactoring, including changes to package boundaries, public SDK contracts, the technology stack or the data model. Explain the problem, options and trade-offs first.
- At the end of every milestone, assign a separate, independent agent specifically to look for overengineering across the milestone. Ask which abstractions, dependencies, code paths or tests could be removed or simplified while preserving agreed behavior. Record the outcome, including when no changes are warranted. The review is mandatory. Refactor only when the benefit is clear.
- If an independent reviewer is unavailable, report the gap and keep the required review pending.

# Cleanup

- Track the processes, ports, temporary files and local changes you create. Before finishing, including after failure or cancellation, stop your background jobs, servers and test browsers, remove your disposable artifacts and restore temporary settings. Subagents clean up their own work. The primary agent verifies cleanup across the task.
- Preserve deliverables, shared caches, existing services and other contributors' work. Verify ownership before stopping a process or deleting a file. Never use broad process kills or repository-wide cleanup commands.
- Check the working tree and any ports you opened. If the user needs a live preview, leave only the requested service running, report how to stop it and shut it down when the review ends. Report any cleanup you could not safely complete.

# Git workflow

- Inspect the working tree and preserve changes made by others. Work on a short-lived task branch based on main, named `<type>/GAM-<id>-<short-description>`. Keep related work on the same branch.
- The primary agent may create branches and local commits independently. Subagents commit only when explicitly assigned to do so. Review the staged diff, run relevant checks and commit only the intended files.
- Use English Conventional Commits. Keep each commit focused on one logical change, including its tests and related task updates where appropriate. Use a scope and a `Refs: GAM-<id>` footer when applicable.
- The primary agent may merge task branches into local `main` without further user approval once the required checks pass and required reviews are complete.
- Obtain separate explicit user approval for pushing changes and for rewriting existing history.

# Task management

- Use Backlog.md as the single source of truth for tasks. Run its CLI from the project root to search and make changes. Check for an existing task before creating one.
- Save ideas as drafts until their scope is agreed. Choosing a tool or creating a task does not authorize implementation.
- Maintain the backlog proactively as discussions progress. Check acceptance criteria and dependencies before starting work. Keep statuses aligned with actual progress and verify results before marking tasks complete.
- Keep task lists, statuses, and implementation details out of agent instructions.
