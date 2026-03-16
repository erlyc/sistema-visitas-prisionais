import { type AuthorizedReligiousMemberModel, AuthorizedReligiousMemberMemberRole } from "@/sdk/database/orm/orm_authorized_religious_member";
import { type CredentialSettingsModel } from "@/sdk/database/orm/orm_credential_settings";

export interface MemberCredentialData {
  religiousInstitutionName: string;
  prisonUnits: string;
  fullName: string;
  documentType: string;
  documentNumber: string;
  documentIssuer: string;
  documentIssueDate: string;
  address: string;
  registrationNumber: string;
  registrationDate: string;
  credentialType: "Coordenador(a)" | "Supervisor(a)" | "Membro";
  issueDate: string;
  expiryDate: string;
  coordinatorName: string;
  photoUrl?: string;
  coordinatorSignatureSpace: boolean;
  organizationName?: string;
  organizationLogoUrl?: string;
  stateLogoUrl?: string;
  headerColor?: string;
  showOrganizationLogo?: boolean;
  showOrganizationName?: boolean;
  footerText?: string;
  fontSizeHeader?: number;
  fontSizeBody?: number;
  fontSizeData?: number;
  showReligiousInstitution?: boolean;
  showPrisonUnits?: boolean;
  showDocumentIssuer?: boolean;
  showDocumentIssueDate?: boolean;
  showAddress?: boolean;
  showRegistrationNumber?: boolean;
  showRegistrationDate?: boolean;
  showCoordinatorName?: boolean;
  qrCodeData?: string;
}

export function memberToCredentialData(
  member: AuthorizedReligiousMemberModel,
  institutionName: string,
  documentData?: {
    documentType?: string;
    documentNumber?: string;
    documentIssuer?: string;
    documentIssueDate?: string;
    address?: string;
    coordinatorName?: string;
  },
  settings?: CredentialSettingsModel | null
): MemberCredentialData {
  const roleLabels = {
    [AuthorizedReligiousMemberMemberRole.Coordinator]: "Coordenador(a)" as const,
    [AuthorizedReligiousMemberMemberRole.Supervisor]: "Supervisor(a)" as const,
    [AuthorizedReligiousMemberMemberRole.Member]: "Membro" as const,
    [AuthorizedReligiousMemberMemberRole.Unspecified]: "Membro" as const,
  };

  const issueDate = new Date().toISOString().split("T")[0];
  const expiryDate = new Date(new Date().setFullYear(new Date().getFullYear() + 1))
    .toISOString()
    .split("T")[0];

  // Generate QR Code data with essential credential information
  const registrationNumber = member.id.substring(0, 8).toUpperCase();

  // Create credential data object
  const credentialData = {
    id: registrationNumber,
    nome: member.full_name,
    tipo: roleLabels[member.member_role],
    validade: expiryDate,
    documento: documentData?.documentNumber || "",
    instituicao: institutionName,
  };

  // Encode credential data as base64 for URL
  const encodedData = btoa(JSON.stringify(credentialData));

  // Generate URL that points to the validation page with encoded data
  const baseUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const qrCodeData = `${baseUrl}/#validar?data=${encodedData}`;

  return {
    religiousInstitutionName: institutionName,
    prisonUnits: member.prison_unit_name,
    fullName: member.full_name,
    documentType: documentData?.documentType || "RG",
    documentNumber: documentData?.documentNumber || "",
    documentIssuer: documentData?.documentIssuer || "",
    documentIssueDate: documentData?.documentIssueDate || "",
    address: documentData?.address || "",
    registrationNumber,
    registrationDate: new Date(parseInt(member.create_time) * 1000)
      .toISOString()
      .split("T")[0],
    credentialType: roleLabels[member.member_role],
    issueDate,
    expiryDate,
    coordinatorName: documentData?.coordinatorName || "",
    photoUrl: member.photo_url || undefined,
    coordinatorSignatureSpace: true,
    organizationName: settings?.organization_name,
    organizationLogoUrl: settings?.organization_logo_url || undefined,
    stateLogoUrl: settings?.state_logo_url || undefined,
    headerColor: settings?.header_color || "#1e3a8a",
    showOrganizationLogo: settings?.show_organization_logo ?? true,
    showOrganizationName: settings?.show_organization_name ?? true,
    footerText: settings?.footer_text || undefined,
    fontSizeHeader: settings?.font_size_header ?? 6.5,
    fontSizeBody: settings?.font_size_body ?? 6,
    fontSizeData: settings?.font_size_data ?? 6,
    showReligiousInstitution: settings?.show_religious_institution ?? true,
    showPrisonUnits: settings?.show_prison_units ?? true,
    showDocumentIssuer: settings?.show_document_issuer ?? true,
    showDocumentIssueDate: settings?.show_document_issue_date ?? true,
    showAddress: settings?.show_address ?? true,
    showRegistrationNumber: settings?.show_registration_number ?? true,
    showRegistrationDate: settings?.show_registration_date ?? true,
    showCoordinatorName: settings?.show_coordinator_name ?? true,
    qrCodeData,
  };
}
