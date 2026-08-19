import express from 'express'
import cors from 'cors'
import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const app = express()
const PORT = Number(process.env.PORT || 4000)
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const dbPath = path.join(__dirname, 'data.json')
app.use(cors())
app.use(express.json())

const daysAgo = (days) => new Date(Date.now() - days * 86400000).toISOString()
const activityTypes = ['Joined community', 'Viewed content', 'Posted a question', 'Commented', 'Replied', 'Shared a resource', 'Participated in a peer discussion', 'Attended a community activity']
const spaces = ['Tools & Systems', 'Finance Leadership', 'Founders Circle', 'Career Growth', 'Operations Lab']
const owners = ['Santhiya', 'Community Manager', 'Finance Community Lead']
const nextActions = ['Send welcome message', 'Invite to relevant discussion', 'Check in', 'Suggest relevant community space', 'Invite contribution', 'Re-engage after inactivity']
const followUpStatuses = ['Open', 'Completed']
const followUpPriorities = ['High', 'Medium', 'Low']
const maxFieldLength = 120

function seed() {
  const profiles = [
    ['Ari Vale', 'Finance Manager', 'Northstar Ledger', 'Financial planning', 4, 'Tools & Systems', 2, 1],
    ['Mina Okafor', 'Controller', 'Juniper Works', 'Accounting operations', 12, 'Operations Lab', 0, 2],
    ['Theo Park', 'Head of Finance', 'Brightwell Studio', 'Finance leadership', 28, 'Finance Leadership', 1, 9],
    ['Leena Shah', 'FP&A Lead', 'Cedar & Finch', 'Forecasting', 9, 'Founders Circle', 4, 12],
    ['Jon Bell', 'Finance Analyst', 'Orbit Grove', 'Data and reporting', 52, 'Tools & Systems', 1, 0],
    ['Nia Mensah', 'CFO', 'Harborlight Co', 'Strategic finance', 67, 'Finance Leadership', 2, 5],
    ['Samir Cole', 'Revenue Operations', 'Morrow Labs', 'Revenue operations', 84, 'Operations Lab', 2, 1],
    ['Rhea Lin', 'Finance Director', 'Paper Kite', 'People and process', 105, 'Career Growth', 0, 0],
    ['Owen Brooks', 'Founder', 'Maple Metric', 'Cash flow', 145, 'Founders Circle', 0, 0],
    ['Ivy Stone', 'Bookkeeper', 'Pinecone Digital', 'Bookkeeping', 6, 'Operations Lab', 2, 0],
    ['Kai Rivera', 'Finance Lead', 'Blue Oak Systems', 'Systems and automation', 18, 'Tools & Systems', 0, 3],
    ['Priya Nair', 'VP Finance', 'Cloudberry House', 'Finance leadership', 35, 'Finance Leadership', 1, 11],
    ['Eli Ward', 'Ops Manager', 'Kindred Supply', 'Operations', 78, 'Operations Lab', 2, 0],
    ['Zara Cole', 'Finance Partner', 'Lumen Fieldworks', 'Business partnering', 130, 'Career Growth', 0, 0],
    ['Noah Grant', 'Founder', 'Willow & Co', 'Founder finance', 2, 'Founders Circle', 1, 0],
    ['Uma Chen', 'Treasury Lead', 'Silver Fern', 'Treasury', 42, 'Tools & Systems', 2, 2]
  ]
  const members = profiles.map((p, index) => ({ id: `member-${index + 1}`, name: p[0], role: p[1], company: p[2], financeArea: p[3], joinDate: daysAgo(p[4]).slice(0, 10), communitySpace: p[5], owner: owners[p[6]], nextAction: nextActions[index % nextActions.length], followUpDueDate: daysAgo(Math.max(0, p[4] > 45 ? 3 : 7)).slice(0, 10), followUpStatus: 'Open', createdAt: daysAgo(p[4]) }))
  const activities = []
  profiles.forEach((p, index) => {
    for (let i = 0; i < p[7]; i += 1) {
      const activityAge = index === 6 ? 60 : Math.max(1, (i + 1) * 3 + index)
      activities.push({ id: randomUUID(), memberId: `member-${index + 1}`, date: daysAgo(activityAge).slice(0, 10), type: activityTypes[(i + index) % activityTypes.length], communitySpace: p[5], description: ['Explored a community resource', 'Shared a practical finance workflow', 'Joined a thoughtful peer exchange'][i % 3] })
    }
  })
  return { members, activities }
}
async function load() {
  if (!existsSync(dbPath)) { const fresh = seed(); await writeFile(dbPath, JSON.stringify(fresh, null, 2)); return fresh }
  const db = JSON.parse(await readFile(dbPath, 'utf8'))
  let changed = false
  const membersById = new Map(db.members.map((member) => [member.id, member]))
  db.activities = db.activities.map((activity) => {
    const member = membersById.get(activity.memberId)
    if (member && activity.date < member.joinDate) {
      changed = true
      return { ...activity, date: member.joinDate }
    }
    return activity
  })
  const seededAtRiskActivity = db.activities.some((activity) => activity.memberId === 'member-7' && Math.floor((Date.now() - new Date(activity.date)) / 86400000) > 45)
  if (!db.members.length || !seededAtRiskActivity) { const fresh = seed(); await writeFile(dbPath, JSON.stringify(fresh, null, 2)); return fresh }
  db.members = db.members.map((member) => ({ ...member, followUpStatus: member.followUpStatus || 'Open', followUpDueDate: member.followUpDueDate || null }))
  if (changed) await writeFile(dbPath, JSON.stringify(db, null, 2))
  return db
}
const activityState = (member, activities) => {
  const mine = activities.filter((a) => a.memberId === member.id).sort((a, b) => b.date.localeCompare(a.date))
  const age = Math.floor((Date.now() - new Date(member.joinDate)) / 86400000)
  const recent = mine.length ? Math.floor((Date.now() - new Date(mine[0].date)) / 86400000) : age
  const frequency = mine.filter((a) => (Date.now() - new Date(a.date)) < 30 * 86400000).length
  if (age <= 14 && mine.length <= 2) return 'Newly joined'
  if (mine.length >= 8 && frequency >= 3 && recent <= 21) return 'Highly active'
  if (mine.length === 0 || recent > 90) return 'Dormant'
  if (recent > 45 || (mine.length >= 2 && frequency === 0)) return 'At risk'
  return 'Active'
}
const followUpPriority = (state) => state === 'Dormant' ? 'High' : state === 'At risk' ? 'Medium' : state === 'Newly joined' ? 'Low' : null
const dateStatus = (member, state) => {
  if (member.followUpStatus === 'Completed' || !followUpPriority(state)) return 'Completed'
  if (!member.followUpDueDate) return 'Open'
  const today = new Date(new Date().toISOString().slice(0, 10))
  const due = new Date(`${member.followUpDueDate}T00:00:00`)
  return due < today ? 'Overdue' : due.getTime() === today.getTime() ? 'Due Today' : 'Open'
}
const withState = (member, activities) => {
  const mine = activities.filter((activity) => activity.memberId === member.id).sort((a, b) => b.date.localeCompare(a.date))
  const state = activityState(member, activities)
  const priority = member.followUpPriority || followUpPriority(state)
  return { ...member, activityState: state, lastActivityDate: mine[0]?.date || null, activityCount: mine.length, recentActivityCount: mine.filter((activity) => (Date.now() - new Date(activity.date)) < 30 * 86400000).length, activitiesThisWeek: mine.filter((activity) => (Date.now() - new Date(activity.date)) < 7 * 86400000).length, activitiesThisMonth: mine.filter((activity) => (Date.now() - new Date(activity.date)) < 30 * 86400000).length, followUpPriority: priority, followUpStatus: member.followUpStatus || 'Open', followUpDueDate: member.followUpDueDate || null, followUpWorkflowStatus: dateStatus({ ...member, followUpPriority: priority }, state) }
}
const save = async (db) => writeFile(dbPath, JSON.stringify(db, null, 2))
const isDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T12:00:00`).getTime())
const cleanText = (value) => typeof value === 'string' ? value.trim() : value
function validateMember(body) {
  const required = ['name', 'role', 'company', 'financeArea', 'joinDate', 'communitySpace', 'owner', 'nextAction']
  if (required.some((key) => !cleanText(body[key]))) return 'All member fields are required'
  if (required.some((key) => typeof body[key] !== 'string' || cleanText(body[key]).length > maxFieldLength)) return 'Member fields must be text under 120 characters'
  if (!isDate(body.joinDate)) return 'Join date must use YYYY-MM-DD'
  if (new Date(`${body.joinDate}T12:00:00`) > new Date()) return 'Join date cannot be in the future'
  if (!spaces.includes(body.communitySpace)) return 'Choose a valid community space'
  if (!owners.includes(body.owner)) return 'Choose a valid owner'
  if (!nextActions.includes(body.nextAction)) return 'Choose a valid next action'
  if (body.followUpStatus && !followUpStatuses.includes(body.followUpStatus)) return 'Choose a valid follow-up status'
  if (body.followUpPriority && !followUpPriorities.includes(body.followUpPriority)) return 'Choose a valid follow-up priority'
  if (body.followUpDueDate && !isDate(body.followUpDueDate)) return 'Follow-up due date must use YYYY-MM-DD'
  return null
}
function validateActivity(body) {
  if (['memberId', 'date', 'type', 'communitySpace', 'description'].some((key) => !cleanText(body[key]))) return 'All activity fields are required'
  if (!isDate(body.date) || new Date(`${body.date}T12:00:00`) > new Date()) return 'Activity date must be valid and not in the future'
  if (!activityTypes.includes(body.type)) return 'Choose a valid activity type'
  if (!spaces.includes(body.communitySpace)) return 'Choose a valid community space'
  if (typeof body.description !== 'string' || body.description.trim().length > maxFieldLength) return 'Activity description must be under 120 characters'
  return null
}
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next)

app.get('/api/members', asyncRoute(async (_req, res) => { const db = await load(); res.json(db.members.map((m) => withState(m, db.activities))) }))
app.get('/api/members/:id', asyncRoute(async (req, res) => { const db = await load(); const member = db.members.find((m) => m.id === req.params.id); if (!member) return res.status(404).json({ error: 'Member not found' }); res.json(withState(member, db.activities)) }))
app.post('/api/members', asyncRoute(async (req, res) => { const error = validateMember(req.body); if (error) return res.status(400).json({ error }); const db = await load(); const member = { ...req.body, id: randomUUID(), createdAt: new Date().toISOString() }; db.members.push(member); await save(db); res.status(201).json(withState(member, db.activities)) }))
app.put('/api/members/:id', asyncRoute(async (req, res) => { const db = await load(); const index = db.members.findIndex((m) => m.id === req.params.id); if (index < 0) return res.status(404).json({ error: 'Member not found' }); const updated = { ...db.members[index], ...req.body, id: req.params.id }; const error = validateMember(updated); if (error) return res.status(400).json({ error }); db.members[index] = updated; await save(db); res.json(withState(updated, db.activities)) }))
app.delete('/api/members/:id', asyncRoute(async (req, res) => { const db = await load(); const member = db.members.find((item) => item.id === req.params.id); if (!member) return res.status(404).json({ error: 'Member not found' }); db.members = db.members.filter((item) => item.id !== req.params.id); db.activities = db.activities.filter((activity) => activity.memberId !== req.params.id); await save(db); res.json({ message: 'Member deleted successfully.' }) }))
app.get('/api/activities/member/:memberId', asyncRoute(async (req, res) => { const db = await load(); if (!db.members.some((member) => member.id === req.params.memberId)) return res.status(404).json({ error: 'Member not found' }); res.json(db.activities.filter((a) => a.memberId === req.params.memberId).sort((a, b) => b.date.localeCompare(a.date))) }))
app.post('/api/activities', asyncRoute(async (req, res) => { const error = validateActivity(req.body); if (error) return res.status(400).json({ error }); const db = await load(); if (!db.members.some((m) => m.id === req.body.memberId)) return res.status(404).json({ error: 'Member not found' }); const activity = { ...req.body, id: randomUUID(), description: req.body.description.trim() }; db.activities.push(activity); await save(db); res.status(201).json(activity) }))
app.get('/api/dashboard/stats', asyncRoute(async (_req, res) => { const db = await load(); const members = db.members.map((m) => withState(m, db.activities)); const states = ['Newly joined', 'Active', 'Highly active', 'At risk', 'Dormant']; const counts = Object.fromEntries(states.map((state) => [state, members.filter((m) => m.activityState === state).length])); const weekAgo = Date.now() - 7 * 86400000; const spaceParticipation = spaces.map((space) => { const activities = db.activities.filter((activity) => activity.communitySpace === space); return { space, members: members.filter((m) => m.communitySpace === space).length, activeMembers: new Set(activities.filter((activity) => new Date(activity.date).getTime() >= weekAgo).map((activity) => activity.memberId)).size, activities: activities.length, recentActivity: activities.sort((a, b) => b.date.localeCompare(a.date))[0]?.date || null } }).sort((a, b) => b.activities - a.activities); const followUps = members.filter((m) => ['Newly joined', 'At risk', 'Dormant'].includes(m.activityState)); const recentActivities = [...db.activities].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map((a) => ({ ...a, memberName: db.members.find((m) => m.id === a.memberId)?.name || 'Unknown member' })); res.json({ totalMembers: members.length, activitiesThisWeek: db.activities.filter((activity) => new Date(activity.date).getTime() >= weekAgo).length, followUpsDue: followUps.filter((member) => member.followUpWorkflowStatus !== 'Completed').length, followUps, ...counts, stateDistribution: states.map((state) => ({ state, count: counts[state] })), spaceParticipation, recentActivities }) }))
app.use((_req, res) => res.status(404).json({ error: 'Route not found' }))
app.use((error, _req, res, _next) => { console.error(error); res.status(500).json({ error: 'Unexpected server error' }) })
load().then(() => app.listen(PORT, () => console.log(`Friends of Finance API running at http://localhost:${PORT}`)))
