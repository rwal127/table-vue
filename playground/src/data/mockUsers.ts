import type { TableRowBase } from '../../../src'

/** One synthetic directory user for the playground server-table demo. */
export interface PlaygroundUser extends TableRowBase {
  name: string
  email: string
  team: string
  role: string
  status: string
  score: number
}

export const mockUsers: readonly PlaygroundUser[] = [
  { key: 'user-01', name: 'Maya Patel', email: 'maya.patel@acme.example', team: 'Team North', role: 'Analyst', status: 'Active', score: 78 },
  { key: 'user-02', name: 'Liam Walsh', email: 'liam.walsh@acme.example', team: 'Team South', role: 'Reviewer', status: 'Invited', score: 64 },
  { key: 'user-03', name: 'Ines Laurent', email: 'ines.laurent@acme.example', team: 'Team East', role: 'Manager', status: 'Active', score: 91 },
  { key: 'user-04', name: 'Noah Chen', email: 'noah.chen@acme.example', team: 'Team West', role: 'Specialist', status: 'Paused', score: 52 },
  { key: 'user-05', name: 'Clara Diaz', email: 'clara.diaz@acme.example', team: 'Team North', role: 'Coordinator', status: 'Active', score: 83 },
  { key: 'user-06', name: 'Diego Santos', email: 'diego.santos@acme.example', team: 'Team South', role: 'Analyst', status: 'Active', score: 69 },
  { key: 'user-07', name: 'Elena Petrova', email: 'elena.petrova@acme.example', team: 'Team East', role: 'Specialist', status: 'Invited', score: 74 },
  { key: 'user-08', name: 'Farid Hassan', email: 'farid.hassan@acme.example', team: 'Team West', role: 'Reviewer', status: 'Active', score: 58 },
  { key: 'user-09', name: 'Grace Kim', email: 'grace.kim@acme.example', team: 'Team Central', role: 'Manager', status: 'Active', score: 88 },
  { key: 'user-10', name: 'Hugo Silva', email: 'hugo.silva@acme.example', team: 'Team North', role: 'Analyst', status: 'Paused', score: 47 },
  { key: 'user-11', name: 'Alice Rivera', email: 'alice.rivera@acme.example', team: 'Team South', role: 'Coordinator', status: 'Active', score: 95 },
  { key: 'user-12', name: 'Jonah Reed', email: 'jonah.reed@acme.example', team: 'Team East', role: 'Analyst', status: 'Active', score: 61 },
  { key: 'user-13', name: 'Kira Novak', email: 'kira.novak@acme.example', team: 'Team West', role: 'Specialist', status: 'Invited', score: 72 },
  { key: 'user-14', name: 'Ben Okafor', email: 'ben.okafor@acme.example', team: 'Team Central', role: 'Reviewer', status: 'Active', score: 80 },
  { key: 'user-15', name: 'Olga Ivanova', email: 'olga.ivanova@acme.example', team: 'Team North', role: 'Manager', status: 'Active', score: 86 },
  { key: 'user-16', name: 'Pablo Cruz', email: 'pablo.cruz@acme.example', team: 'Team South', role: 'Specialist', status: 'Paused', score: 55 },
  { key: 'user-17', name: 'Quinn Harper', email: 'quinn.harper@acme.example', team: 'Team East', role: 'Coordinator', status: 'Active', score: 67 },
  { key: 'user-18', name: 'Rosa Marin', email: 'rosa.marin@acme.example', team: 'Team West', role: 'Analyst', status: 'Active', score: 76 },
  { key: 'user-19', name: 'Samir Khan', email: 'samir.khan@acme.example', team: 'Team Central', role: 'Specialist', status: 'Invited', score: 63 },
  { key: 'user-20', name: 'Tessa Brooks', email: 'tessa.brooks@acme.example', team: 'Team North', role: 'Reviewer', status: 'Active', score: 70 },
  { key: 'user-21', name: 'Umar Farooq', email: 'umar.farooq@acme.example', team: 'Team South', role: 'Manager', status: 'Active', score: 84 },
  { key: 'user-22', name: 'Vera Lindholm', email: 'vera.lindholm@acme.example', team: 'Team East', role: 'Analyst', status: 'Paused', score: 49 },
  { key: 'user-23', name: 'Will Novak', email: 'will.novak@acme.example', team: 'Team West', role: 'Coordinator', status: 'Active', score: 79 },
]
