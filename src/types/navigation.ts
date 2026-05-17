import type {LocationDoc, UserDoc, TeamDoc} from './index';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type AdminTabParamList = {
  Dashboard: undefined;
  Users: undefined;
  Locations: undefined;
  Teams: undefined;
  Trends: undefined;
};

export type AdminStackParamList = {
  AdminTabs: undefined;
  AddEditLocation: {location?: LocationDoc} | undefined;
  EditUser: {user: UserDoc};
  AddEditTeam: {team?: TeamDoc} | undefined;
};

export type LeaderTabParamList = {
  Overview: undefined;
  Attendance: undefined;
  Punctuality: undefined;
};

export type UserTabParamList = {
  Dashboard: undefined;
  History: undefined;
  Map: undefined;
};

export type RootStackParamList = {
  Auth: undefined;
  AdminMain: undefined;
  LeaderMain: undefined;
  UserMain: undefined;
};
