import { ProgramType } from "./ProgramType";

export interface Member {
  idMember?: number;
  firstName?: string;
  lastName?: string;
  age?: number;
  phoneNumber?: string;
  programType?: ProgramType;
  prix?: number;
  reste?: number;
  startDate: string;
    endDate: string;
}
