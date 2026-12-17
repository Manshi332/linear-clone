# Linear Clone: keyboard-first issue tracker

A clean-room recreation of [Linear](https://linear.app)'s issue-tracking experience, built with **Next.js 15, React 19, TypeScript, Tailwind CSS 4 and Zustand**.

### 🔗 Live demo: **https://linear-clone-taupe.vercel.app**
*(No sign-up needed. Open the link and start using it.)*

> **Clone Hackathon build.** Made for the haX.baby Clone Hackathon as an educational project. It is **not affiliated with, endorsed by, or connected to Linear**. All code, icons and the app logo were written from scratch. No Linear assets, CSS or JavaScript were copied, scraped or hotlinked.

![Issue list](docs/screenshot-list.png)

---

## Contents

1. [What is this?](#1-what-is-this)
2. [Try it in 2 minutes](#2-try-it-in-2-minutes)
3. [How the demo data works](#3-how-the-demo-data-works)
4. [User guide: every feature](#4-user-guide-every-feature)
5. [All keyboard shortcuts](#5-all-keyboard-shortcuts)
6. [Edge cases handled](#6-edge-cases-handled)
7. [Mobile and accessibility](#7-mobile-and-accessibility)
8. [FAQ](#8-faq)
9. [Tech stack and architecture](#9-tech-stack-and-architecture)
10. [Run it on your own computer](#10-run-it-on-your-own-computer)
11. [Deploy your own copy](#11-deploy-your-own-copy)
12. [AI disclosure and license](#12-ai-disclosure-and-license)

---

## 1. What is this?

Linear is a tool software teams use to track their work. Each piece of work is an **issue**, such as *"Fix login bug"* or *"Add dark mode"*. Every issue has a status, a priority, an assignee, labels, a project and a due date.

This project rebuilds that experience in the browser:

- **Issue list** grouped by status, priority, assignee or project
- **Board view** (Kanban) with drag and drop
- **Issue page** with in-place editing, sub-issues, comments and an activity history
- **Projects** with progress tracking
- **Command menu** (`Ctrl/⌘ + K`) and **keyboard shortcuts for almost everything**
- **Undo / redo**, data saved in the browser, sync across tabs, filters saved in the URL
- **Dark and light themes**, and a **mobile layout** down to 390px

| Board view | Issue page |
|---|---|
| ![Board](docs/screenshot-board.png) | ![Issue](docs/screenshot-issue.png) |

---

## 2. Try it in 2 minutes

Open the live link, then:

| # | Do this | What happens |
|---|---|---|
| 1 | Press **`J`** a few times | Focus moves down the list (a blue bar on the left of the row) |
| 2 | Press **`S`**, then **`5`** | The focused issue's status changes to **Done** |
| 3 | Press **`Ctrl + Z`** (`⌘ Z` on Mac) | The change is undone |
| 4 | Press **`X`** on two rows, then **`P`**, then **`1`** | Both issues become **Urgent** (bulk edit) |
| 5 | Press **`Ctrl + B`** | Switches to the **board**. Drag a card to another column |
| 6 | Press **`C`**, type a title, press **`Ctrl + Enter`** | A new issue is created |
| 7 | Press **`Ctrl + K`** and type `board` | The command menu finds actions and issues |
| 8 | Press **`Enter`** on a focused issue | Opens its page. **`J`/`K`** move to the next or previous issue, **`Esc`** goes back |
| 9 | Refresh the page | Everything you changed is still there |
| 10 | Press **`?`** | Shows every shortcut |

---

## 3. How the demo data works

- On your **first visit** the app loads a **sample workspace** (`src/lib/seed.ts`): company *Acme Labs*, 2 teams (**Engineering `ENG`** and **Design `DES`**), 5 people, 3 projects, 5 labels and about 29 issues. **These people and issues are made up** so the app isn't empty.
- **Every change you make is real** and is saved in **your browser** (localStorage). Refresh, close the tab or come back tomorrow, and your changes are still there.
- **Each visitor has their own copy.** There is no server or database, so your changes are invisible to anyone else and theirs to you.
- **Reset:** click the **↻** button at the bottom-left of the sidebar (or `Ctrl+K` → *Reset demo data*) to restore the sample workspace. This can be undone too.
- You are signed in as **Manshi** (shown at the bottom-left). "My issues" means issues assigned to this user.

---

## 4. User guide: every feature

### 4.1 Layout

| Area | What it contains |
|---|---|
| **Sidebar (left)** | Workspace name, 🔍 search (opens the command menu), ✏️ new issue, **My issues** (with an open-issue count), **Projects**, and **Your teams** (Engineering and Design, each with *Issues* and *Projects*). At the bottom: your name, ☀️/🌙 theme toggle, ⌨️ shortcuts, ↻ reset demo data |
| **Header (top)** | Page title, quick tabs **All issues / Active / Backlog**, list/board toggle, **Display** options |
| **Filter bar** | Search box and **Filter** button. Active filters appear as removable chips |
| **Main area** | The list, the board, or the issue page |

Press **`[`** to hide or show the sidebar on desktop.

### 4.2 Issue list

- Issues are **grouped** (by status by default). Click a group header to **collapse or expand** it. The **+** on a group header creates an issue already set to that group's status, priority, assignee or project.
- Each row shows the **priority icon**, **ID** (e.g. `ENG-7`), **status icon**, **title**, **sub-issue progress** (e.g. `1/2`), **labels**, **project**, **due date**, **created date** and **assignee avatar**. Some of these hide on narrow screens.
- **Click** a row to open the issue.
- **Click the priority icon, status icon or avatar** on a row to change it directly.
- **Hover** a row, or use **`J`/`K`**, to *focus* it (a blue bar on the left). Shortcuts like `S`, `P`, `A`, `L` act on the focused issue.
- **Select** issues with **`X`**, the checkbox that appears on hover, or **`Ctrl+A`** for all. A **selection bar** appears at the bottom with Status, Priority, Assignee, Labels and Delete. **`Esc`** clears the selection.

**Status workflow:** Backlog → Todo → In Progress → In Review → Done / Canceled.
**Priorities:** Urgent (orange !), High (3 bars), Medium (2 bars), Low (1 bar), No priority (dashes).
**Due dates** are coloured: 🔴 overdue · 🟠 today or within 3 days · grey later. Done and canceled issues are always grey.

### 4.3 Quick tabs

| Tab | Shows |
|---|---|
| **All issues** | Everything |
| **Active** | Todo, In Progress and In Review |
| **Backlog** | Backlog only |

### 4.4 Display options

Click **Display** (top right):

- **Layout:** List or Board (also `Ctrl+B`, or the two icons next to Display)
- **Grouping** (list): Status, Priority, Assignee, Project or No grouping
- **Ordering:** Priority, Last updated, Last created, Due date or Title
- **Show completed issues:** hide or show Done and Canceled

These settings are **remembered separately for each view** (Engineering, Design, My issues).

### 4.5 Search and filters

- **Search:** press **`/`** or click the search box. It matches issue **titles and IDs**, and tolerates typos (fuzzy matching). `Esc` clears it.
- **Filter** button → pick **Status, Priority, Assignee, Labels** or **Project**, then tick one or more values. Within one field, values are combined with OR (e.g. *Todo or In Progress*). Different fields are combined with AND.
- Each active filter shows as a chip such as `Status | Todo, In Progress ×`. Click the middle to edit it, or **×** to remove it. **Clear** removes all filters.
- **Filters are saved in the URL**, e.g. `/team/ENG?status=todo&priority=1&q=api`. Copy the link to share or bookmark that exact view.

### 4.6 Board view (Kanban)

- One **column per status**, with counts. Completed columns hide if "Show completed" is off.
- **Drag a card** to another column to change its status. The column highlights when you're over it. On touch screens, **press and hold** a card briefly, then drag.
- **Click** a card to open it. **+** on a column creates an issue with that status.
- Cards show the ID, title, status, priority, due date, labels and assignee.

### 4.7 Creating an issue

Open the **New issue** window with **`C`**, the ✏️ button in the sidebar, a **+** on a group or column, `Ctrl+K` → *Create new issue*, or the round **✏️ button** on phones.

- **Team** (top-left dropdown): ENG or DES. The new issue gets the next ID, e.g. `ENG-23`.
- **Title** (required): an empty title shows an error. The maximum is 255 characters.
- **Description** (optional).
- **Property chips:** Status, Priority, Assignee, Labels, Project, Due date. Click a chip, or focus it and press `S` / `P` / `A` / `L`.
- **Create more:** tick it to keep the window open after creating, so you can add several issues quickly.
- **Create:** click **Create issue** or press **`Ctrl + Enter`**.
- **Drafts are kept:** if you close the window with `Esc` or by clicking outside, your text is still there when you open it again.

### 4.8 Pickers (status, priority, assignee, labels, project)

All property changes use the same picker:

- **Type** to filter options
- **↑ / ↓** to move, **Enter** to choose, **Esc** to close
- **Number keys** pick instantly when the search box is empty:
  - Status: `1` Backlog · `2` Todo · `3` In Progress · `4` In Review · `5` Done · `6` Canceled
  - Priority: `0` None · `1` Urgent · `2` High · `3` Medium · `4` Low
  - Assignee: `0` No assignee · `1`–`5` people
- **Labels** can be several at once: Enter or click toggles each one, Esc closes.
- With **several issues selected**, the picker changes them all. A tick shows values they all share.

### 4.9 Issue page

Open an issue by clicking it, pressing `Enter` on a focused row, or searching in `Ctrl+K`. The URL looks like `/issue/ENG-7`.

- **Breadcrumb:** Team › (parent issue) › ID.
- **Title:** click to edit (or press **`E`**). **Enter** saves, **Esc** cancels. Empty titles are refused.
- **Description:** click to edit. It saves automatically when you click away.
- **Properties panel** (right side; on phones it appears at the top): Status, Priority, Assignee, Labels, Project, **Due date** (pick a date, or **×** to clear), plus who created the issue and when, and when it was last updated.
- **Sub-issues:** **+ Add sub-issue** opens the create window linked to this issue. A progress bar shows how many are done. A sub-issue shows a *"Sub-issue of …"* link back to its parent.
- **Activity:** a timeline of changes (status changed, assigned, labels updated…) and comments, oldest first.
- **Comments:** type in the box (or press **`M`** to jump there) and press **`Ctrl + Enter`** or **Comment**. Empty comments are refused. You can **delete your own comments** (trash icon on hover), with undo.
- **Header buttons:** `n / total` position with ▲▼ (or **`K`/`J`**) to move through the list you came from, 🔗 **copy link**, 🗑 **delete**.
- **`Esc`** goes back to the list you came from, with the same filters.

### 4.10 Command menu (`Ctrl/⌘ + K`)

A search box for everything:

- **With an issue focused or selected:** Change status, Set priority, Assign to, Change labels, Move to project, Assign to me, Delete, Copy issue link.
- **Actions:** Create new issue, Toggle list/board, Undo, Redo, Switch theme, Keyboard shortcuts, Reset demo data.
- **Navigation:** Go to My issues, Projects, Engineering issues, Design issues.
- **Issues:** recently updated issues when the box is empty; type to search all issues by title or ID.
- **↑ ↓** to move, **Enter** to run, **Esc** to close.

### 4.11 Undo and redo

- **Every change can be undone**: create, edit, status, priority, assignee, labels, project, due date, delete, comments, drag and drop, and reset. The history keeps 50 steps.
- **`Ctrl + Z`** undoes and **`Ctrl + Shift + Z`** (or `Ctrl + Y`) redoes. Deleting and bulk edits also show a toast with an **Undo** button.
- In a text box, `Ctrl + Z` undoes your *typing* instead, as you'd expect.

### 4.12 Projects page

- Lists each project with its **status** (Planned, In progress, Paused, Completed), **lead**, **target date** and **progress** (done ÷ total, ignoring canceled issues).
- **Click a project** to see that team's issues filtered to it.
- Sidebar → *Team → Projects* shows only that team's projects.

### 4.13 My issues

All issues assigned to you (Manshi), across both teams, with the same list, board, tabs, display options and filters. New issues created here are assigned to you automatically.

### 4.14 Themes

Click ☀️/🌙 at the bottom of the sidebar, or use `Ctrl+K` → *Switch theme*. Your choice is remembered, and the page never flashes white when loading in dark mode.

---

## 5. All keyboard shortcuts

`⌘` = `Ctrl` on Windows and Linux. Shortcuts don't fire while you're typing in a text box (except `Ctrl+K`).

### General
| Keys | Action |
|---|---|
| `Ctrl K` | Command menu |
| `C` | Create issue |
| `/` | Search the current list |
| `?` | Show all shortcuts |
| `Ctrl Z` | Undo |
| `Ctrl Shift Z` / `Ctrl Y` | Redo |
| `[` | Hide / show sidebar |
| `Esc` | Close a window, clear selection, or go back |

### Navigation
| Keys | Action |
|---|---|
| `G` then `I` | Go to team issues |
| `G` then `M` | Go to My issues |
| `G` then `P` | Go to Projects |
| `Ctrl B` | Toggle list / board |

### Issue list
| Keys | Action |
|---|---|
| `J` / `↓` | Move focus down |
| `K` / `↑` | Move focus up |
| `Enter` | Open focused issue |
| `X` | Select / deselect focused issue |
| `Ctrl A` | Select all visible issues |
| `Esc` | Clear selection, then focus |

### Edit focused or selected issues (also works on the issue page)
| Keys | Action |
|---|---|
| `S` | Change status |
| `P` | Set priority |
| `A` | Assign |
| `I` | Assign to me |
| `L` | Labels |
| `Shift P` | Move to project |
| `Ctrl Backspace` / `Delete` | Delete |

### Issue page
| Keys | Action |
|---|---|
| `J` / `K` | Next / previous issue |
| `E` | Edit title |
| `M` | Write a comment |
| `Esc` | Back to the list |

### Inside windows
| Keys | Action |
|---|---|
| `Ctrl Enter` | Create the issue / send the comment |
| `↑` `↓` `Enter` | Move and choose in pickers and the command menu |
| Number keys | Quick-pick in status, priority and assignee pickers |

---

## 6. Edge cases handled

| Situation | What happens |
|---|---|
| Empty issue title | Inline error, nothing is created |
| Title over 255 characters / description over 20,000 | Input is limited; a counter warns near the limit |
| Empty comment | Inline error, not sent |
| No issues in a view | "No issues yet" screen with a Create button |
| Filters match nothing | "No matching issues" screen with **Clear filters** |
| All issues completed and hidden | Message with a **Show completed** button |
| Opening a deleted or unknown issue (e.g. `/issue/ENG-999`) | "Doesn't exist" page with **Undo** and **Back** |
| Unknown team in the URL | "Team not found" page |
| Unknown page | Custom 404 page |
| Deleting a parent issue | Its sub-issues and comments are deleted too, and it can all be undone in one step |
| Saved data corrupted or from an old version | Detected on load; the demo data is restored and a message explains it, with no crash |
| Browser storage full or blocked | Warning toast; the app keeps working in memory |
| App open in two tabs | Changes in one tab appear in the other |
| Invalid filter values in the URL | Ignored safely |
| Slow first load | Skeleton placeholders instead of a blank screen |
| Drag dropped on the same column, or click right after a drag | No change and no accidental navigation |
| Escape inside nested windows | Closes only the top window |

---

## 7. Mobile and accessibility

**Mobile (tested at 390px wide)**
- ☰ button opens the sidebar as a slide-out drawer
- Round ✏️ button (bottom right) to create issues
- Compact rows that hide less important columns
- The board scrolls sideways and snaps to columns; press and hold a card to drag it
- On the issue page, properties appear above the title

**Accessibility**
- Everything works with the keyboard
- Visible focus rings for keyboard users
- Windows trap focus while open and return it when closed
- ARIA roles and labels on lists, pickers, dialogs, icons and buttons
- Respects **"reduce motion"** system settings
- Status and priority use shapes as well as colour

---

## 8. FAQ

**Is this the real Linear?**
No. It's an independent educational clone built for a hackathon.

**Is the data real? Can other people see my changes?**
The starting data is sample data. Your changes are saved only in **your own browser**, and nobody else can see them.

**I broke something / want a fresh start.**
Click ↻ at the bottom-left of the sidebar (Reset demo data).

**Do I need an account?**
No. There is no login or backend.

**Why did my data disappear?**
Clearing browser data, using private/incognito mode, or switching browsers or devices starts fresh, because data lives in that browser's storage.

**Shortcuts aren't working.**
Click on an empty part of the page first. Shortcuts are paused while a text box is focused or a window is open.

---

## 9. Tech stack and architecture

| Area | Choice |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS 4 + CSS-variable design tokens (one set per theme) |
| State | Zustand (data store with undo history + UI store) |
| Drag and drop | @dnd-kit/core |
| Persistence | Browser localStorage, validated on load, synced across tabs |
| Tests | Vitest (18 unit tests for the data logic) |
| Hosting | Vercel |

```
src/
├── app/                      # routes: /team/[key], /my-issues, /projects, /issue/[id], 404
├── components/
│   ├── AppShell.tsx          # loading/saving, tab sync, global shortcuts, windows
│   ├── Sidebar.tsx
│   ├── IssuesView.tsx        # header, tabs, display options, J/K/X/Enter
│   ├── IssueList.tsx         # grouped list rows
│   ├── IssueBoard.tsx        # Kanban board (dnd-kit)
│   ├── FilterBar.tsx         # search + filter chips (saved in URL)
│   ├── CommandPalette.tsx    # Ctrl/⌘ K
│   ├── PropertyMenu.tsx      # one picker for status/priority/assignee/labels/project
│   ├── CreateIssueModal.tsx
│   └── pages/IssuePage.tsx   # issue detail page
├── hooks/useHotkeys.ts       # keyboard shortcut handling
└── lib/
    ├── types.ts              # data types (Workspace, Issue, Project…)
    ├── model.ts              # pure functions: create/update/delete, filter, sort, group, validate
    ├── store.ts              # Zustand stores, undo/redo, shared actions
    ├── seed.ts               # sample workspace
    └── constants.ts          # statuses, priorities, colours
tests/model.test.ts
```

**Key design decision:** every change goes through one function, `commit(label, fn)`, where `fn` is a pure function from `model.ts` that returns a new copy of the workspace. That makes **undo/redo a simple stack of previous copies**, saving a single subscription, and all logic **testable without a browser**.

---

## 10. Run it on your own computer

**Requirements:** [Node.js](https://nodejs.org) 18.18 or newer (the LTS version is recommended).

```bash
git clone https://github.com/Manshi332/linear-clone.git
cd linear-clone
npm install
npm run dev
```

Open **http://localhost:3000**.

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm start` | Run the production build |
| `npm test` | Run unit tests |
| `npm run typecheck` | Check TypeScript types |

**Windows tips**
- Run commands one at a time in Command Prompt or the VS Code terminal.
- If you see `ENOSPC: no space left on device`, your drive is full. Free some space, or move the project to another drive (e.g. `D:\linear-clone`) and run `npm config set cache D:\npm-cache`.
- If you see `Failed to load SWC binary`, delete `node_modules` and `package-lock.json`, then run `npm install` again.

---

## 11. Deploy your own copy

1. Fork or upload this repository to your GitHub account (don't upload `node_modules` or `.next`).
2. Go to **[vercel.com/new](https://vercel.com/new)** and sign in with GitHub.
3. Import the repository and click **Deploy**. Keep the default settings, and add no environment variables.
4. In about a minute you get a live URL like `https://linear-clone-yourname.vercel.app`.

---

