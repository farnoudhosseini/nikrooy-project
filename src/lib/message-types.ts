// farnoudhosseini */ Shapes of the panel messenger. Messages are a section of the panel, not a product, so these
// types live outside the CRM shapes.
import type { CrmSection } from "./crm/sections";

// farnoudhosseini */ One internal message between two accounts of the panel.
export type PanelMessage = {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  body: string;
  read: boolean;
  at: string;
};

// farnoudhosseini */ One reachable account: his section and role build the groups of the picker.
export type MessageContact = {
  id: string;
  name: string;
  role: string;
  section: CrmSection;
  branchName: string;
};
