import { useRef, useState, useEffect } from "react";
import { type AuthorizedReligiousMemberModel, AuthorizedReligiousMemberMemberRole, AuthorizedReligiousMemberORM } from "@/sdk/database/orm/orm_authorized_religious_member";
import { type ReligiousInstitutionModel } from "@/sdk/database/orm/orm_religious_institution";
import { CredentialSettingsORM, type CredentialSettingsModel } from "@/sdk/database/orm/orm_credential_settings";
import { memberToCredentialData, type MemberCredentialData } from "@/lib/credential-types";
import { MemberCredential } from "./MemberCredential";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Printer, Eye, EyeOff } from "lucide-react";

interface CredentialGeneratorProps {
  member: AuthorizedReligiousMemberModel;
  institution: ReligiousInstitutionModel;
}

export function CredentialGenerator({ member, institution }: CredentialGeneratorProps) {
  const credentialRef = useRef<HTMLDivElement>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [settings, setSettings] = useState<CredentialSettingsModel | null>(null);
  const [coordinatorName, setCoordinatorName] = useState("");
  const [documentData, setDocumentData] = useState({
    documentType: "RG",
    documentNumber: "",
    documentIssuer: "",
    documentIssueDate: "",
    address: "",
  });

  useEffect(() => {
    loadSettings();
    loadCoordinatorName();
  }, []);

  const loadSettings = async () => {
    try {
      const orm = CredentialSettingsORM.getInstance();
      const allSettings = await orm.getAllCredentialSettings();
      const activeSetting = allSettings.find(s => s.is_active);
      setSettings(activeSetting || null);
    } catch (err) {
      console.error("Error loading credential settings:", err);
    }
  };

  const loadCoordinatorName = async () => {
    try {
      const orm = AuthorizedReligiousMemberORM.getInstance();
      const allMembers = await orm.getAuthorizedReligiousMemberByInstitutionId(member.institution_id);
      const coordinator = allMembers.find(
        m => m.member_role === AuthorizedReligiousMemberMemberRole.Coordinator && m.is_active
      );
      if (coordinator) {
        setCoordinatorName(coordinator.full_name);
      }
    } catch (err) {
      console.error("Error loading coordinator:", err);
    }
  };

  // Build address from institution data
  const institutionAddress = [
    institution.address_street,
    institution.address_number,
    institution.address_complement,
    institution.address_neighborhood,
    institution.address_city,
    institution.address_state,
    institution.address_zip_code ? `CEP: ${institution.address_zip_code}` : "",
  ]
    .filter(Boolean)
    .join(", ");

  useEffect(() => {
    if (institutionAddress && !documentData.address) {
      setDocumentData(prev => ({ ...prev, address: institutionAddress }));
    }
  }, [institutionAddress]);

  const credentialData: MemberCredentialData = memberToCredentialData(
    member,
    institution.institution_name,
    { ...documentData, coordinatorName },
    settings
  );

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      alert("Por favor, permita pop-ups para imprimir a credencial");
      return;
    }

    const content = credentialRef.current?.innerHTML || "";

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Credencial - ${member.full_name}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm;
            }
            @media print {
              body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
            }
            ${Array.from(document.styleSheets)
              .map((styleSheet) => {
                try {
                  return Array.from(styleSheet.cssRules)
                    .map((rule) => rule.cssText)
                    .join("\n");
                } catch (e) {
                  return "";
                }
              })
              .join("\n")}
          </style>
        </head>
        <body>
          ${content}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();

    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Dados do Documento de Identificação</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="documentType">Tipo de Documento</Label>
              <Input
                id="documentType"
                value={documentData.documentType}
                onChange={(e) =>
                  setDocumentData({ ...documentData, documentType: e.target.value })
                }
                placeholder="RG, CNH, etc."
              />
            </div>
            <div>
              <Label htmlFor="documentNumber">Número do Documento</Label>
              <Input
                id="documentNumber"
                value={documentData.documentNumber}
                onChange={(e) =>
                  setDocumentData({ ...documentData, documentNumber: e.target.value })
                }
                placeholder="Número do documento"
              />
            </div>
            <div>
              <Label htmlFor="documentIssuer">Órgão Emissor</Label>
              <Input
                id="documentIssuer"
                value={documentData.documentIssuer}
                onChange={(e) =>
                  setDocumentData({ ...documentData, documentIssuer: e.target.value })
                }
                placeholder="SSP, DETRAN, etc."
              />
            </div>
            <div>
              <Label htmlFor="documentIssueDate">Data de Emissão do Documento</Label>
              <Input
                id="documentIssueDate"
                type="date"
                value={documentData.documentIssueDate}
                onChange={(e) =>
                  setDocumentData({ ...documentData, documentIssueDate: e.target.value })
                }
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="address">Endereço</Label>
              <Input
                id="address"
                value={documentData.address}
                onChange={(e) =>
                  setDocumentData({ ...documentData, address: e.target.value })
                }
                placeholder="Endereço completo do credenciado"
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="coordinatorName">Coordenador(a) Responsável</Label>
              <Input
                id="coordinatorName"
                value={coordinatorName}
                onChange={(e) => setCoordinatorName(e.target.value)}
                placeholder="Nome do coordenador(a) responsável"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-4">
        <Button
          onClick={() => setShowPreview(!showPreview)}
          variant="outline"
          className="flex-1"
        >
          {showPreview ? (
            <>
              <EyeOff className="mr-2 h-4 w-4" />
              Ocultar Pré-visualização
            </>
          ) : (
            <>
              <Eye className="mr-2 h-4 w-4" />
              Mostrar Pré-visualização
            </>
          )}
        </Button>
        <Button
          onClick={handlePrint}
          className="flex-1 bg-[#1e3a8a] hover:bg-[#1e3a8a]/90"
        >
          <Printer className="mr-2 h-4 w-4" />
          Imprimir Credencial
        </Button>
      </div>

      {showPreview && (
        <div className="border rounded-lg p-4 bg-gray-50">
          <h3 className="text-lg font-semibold mb-4 text-center">
            Pré-visualização da Credencial
          </h3>
          <div className="overflow-x-auto">
            <MemberCredential ref={credentialRef} data={credentialData} />
          </div>
        </div>
      )}

      {/* Elemento oculto para impressão */}
      {!showPreview && (
        <div className="hidden">
          <MemberCredential ref={credentialRef} data={credentialData} />
        </div>
      )}
    </div>
  );
}
