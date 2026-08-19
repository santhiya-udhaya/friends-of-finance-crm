# Friends of Finance Community Activity CRM

A local CRM-style dashboard for managing fictional Friends of Finance community members, activities, engagement states, and human follow-up workflows.

This project is for Task 3. It is local-only and is not deployed.

## Technology

- Frontend: React, Vite, Tailwind CSS, Lucide React
- Backend: Node.js and Express
- Storage: local JSON file at `backend/data.json`
- Database: MongoDB is not required for the current local version

All sample members, companies, and activities are fictional.

## Run Locally

Open two terminals from the project root.

### Backend

```powershell
cd backend
npm install
npm run dev
```

Backend URL: http://localhost:4000

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

Frontend URL: http://localhost:5173

The frontend uses `http://localhost:4000` by default. To change it, copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL`.

## Main Views

- Dashboard
- Members
- Follow-ups
- New Members
- Highly Active
- At Risk / Dormant
- Help
- Member details and activity timeline

## Member Management

Members can be added, edited, searched, filtered, viewed, and deleted. Deleting a member requires confirmation and also removes that member's activity history.

Each member includes:

- Name
- Role
- Company
- Finance area
- Join date
- Community space
- Owner
- Next action
- Follow-up due date
- Follow-up priority and status

## Activity Management

Activities can be recorded from a member detail page. Each activity includes:

- Date
- Activity type
- Community space
- Description

The member timeline displays the newest activity first and highlights the latest activity.

## Activity-State Rules

States are calculated from member and activity data. They are not manually assigned.

- **Newly joined:** joined within 14 days and has up to 2 activities.
- **Highly active:** at least 8 total activities, at least 3 activities in the last 30 days, and activity within the last 21 days.
- **Dormant:** no activities or more than 90 days since the latest activity.
- **At risk:** has activity, but the latest activity is more than 45 days old, or there has been no activity in the last 30 days.
- **Active:** all other members with meaningful recent activity.

The backend recalculates the state whenever members or activities are read or changed.

## Follow-up Workflow

Follow-ups are internal community-management reminders only. Members with `Newly joined`, `At risk`, or `Dormant` states appear in the Follow-ups view.

Follow-up priorities:

- **High:** Dormant
- **Medium:** At risk
- **Low:** Newly joined

Managers can update the owner, next action, due date, priority, and status. Status can be `Open` or `Completed`; the UI also derives `Due Today` and `Overdue` from the due date.

The system never automatically contacts members or sends messages.

## Simulated AI

Member details include **Suggest Next Action**.

This is labelled **Simulated AI** because no real AI API is configured. It only uses existing CRM data such as the member's role, finance area, community space, activity history, and calculated state.

Recommendations:

- Never invent personal information or activity
- Never infer buying intent
- Never send messages automatically
- Always require human review

Displayed safeguard: `AI-assisted recommendation. Human review required.`

## Commercial-Signal Safeguard

Community engagement is not a buying-intent score and does not create sales actions. Activity state, engagement metrics, and follow-up priority remain separate from any future commercial signal.

Any potential commercial signal would need to be clearly labelled and reviewed by a person.

## API Routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/members` | List members with derived metrics and state |
| GET | `/api/members/:id` | Get one member |
| POST | `/api/members` | Add a member |
| PUT | `/api/members/:id` | Update a member or follow-up fields |
| DELETE | `/api/members/:id` | Delete a member and activities |
| GET | `/api/activities/member/:memberId` | Get a member's activity history |
| POST | `/api/activities` | Record an activity |
| GET | `/api/dashboard/stats` | Get dashboard counts and community-space insights |

## Testing

1. Start the backend and frontend using the commands above.
2. Open the dashboard and confirm the fictional sample data is visible.
3. Confirm all five activity states appear across the dashboard and focused views.
4. Add a fictional member, then find it in Members.
5. Edit the member owner and next action.
6. Open the member detail page and record an activity.
7. Confirm the timeline, last activity, weekly count, monthly count, and state update.
8. Search by name, role, company, and finance area.
9. Combine filters for state, community space, owner, priority, and follow-up status.
10. Update a follow-up due date, priority, owner, next action, and completion status.
11. Test the Delete Member confirmation using a temporary fictional record.
12. Use Suggest Next Action and confirm the simulated-AI and human-review labels.
13. Confirm that no automatic messaging or buying-intent score is created.
14. Open Help and review the activity rules, safeguards, and checklist.

## Build Check

To create a production frontend build locally:

```powershell
cd frontend
npm run build
```

## GitHub

The project is connected to:

https://github.com/santhiya-udhaya/friends-of-finance-crm

Future changes can be committed and pushed with:

```powershell
git add .
git commit -m "Describe the change"
git push
```
