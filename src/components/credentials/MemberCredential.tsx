import { forwardRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { type MemberCredentialData } from "@/lib/credential-types";

interface MemberCredentialProps {
  data: MemberCredentialData;
}

export const MemberCredential = forwardRef<HTMLDivElement, MemberCredentialProps>(
  ({ data }, ref) => {
    const formatDate = (dateString: string) => {
      if (!dateString) return "";
      const [year, month, day] = dateString.split("-");
      return `${day}/${month}/${year}`;
    };

    const headerColor = data.headerColor || "#1e3a8a";
    const fontSizeHeader = data.fontSizeHeader ?? 6.5;
    const fontSizeBody = data.fontSizeBody ?? 6;
    const fontSizeData = data.fontSizeData ?? 6;

    return (
      <div ref={ref} className="bg-white p-4 space-y-8">
        {/* ==================== FRENTE DA CREDENCIAL ==================== */}
        <div
          className="w-[86mm] h-[54mm] mx-auto border-2 rounded-lg overflow-hidden shadow-lg relative"
          style={{ borderColor: headerColor }}
        >
          {/* Cabeçalho Institucional */}
          <div
            className="text-white px-3 py-1.5 text-center"
            style={{ backgroundColor: headerColor }}
          >
            <div className="flex items-center justify-center gap-2">
              {data.showOrganizationLogo && data.organizationLogoUrl && (
                <img
                  src={data.organizationLogoUrl}
                  alt="Logo da Organização"
                  className="h-7 w-7 object-contain flex-shrink-0"
                />
              )}
              <div className="leading-tight">
                <p className="font-bold tracking-wide uppercase" style={{ fontSize: `${fontSizeHeader}px` }}>
                  Governo do Estado do Pará
                </p>
                <p className="font-semibold uppercase" style={{ fontSize: `${fontSizeHeader - 1}px` }}>
                  Secretaria de Estado de Administração Penitenciária (SEAP)
                </p>
                <p className="font-medium uppercase" style={{ fontSize: `${fontSizeHeader - 1}px` }}>
                  Diretoria de Reinserção Social
                </p>
                <p className="font-medium uppercase" style={{ fontSize: `${fontSizeHeader - 1}px` }}>
                  Coordenadoria de Assistência Religiosa
                </p>
              </div>
              {data.showOrganizationLogo && data.stateLogoUrl && (
                <img
                  src={data.stateLogoUrl}
                  alt="Logo do Estado"
                  className="h-7 w-7 object-contain flex-shrink-0"
                />
              )}
            </div>
          </div>

          <div className="flex h-[calc(54mm-28px)] p-1.5 gap-1.5">
            {/* Foto */}
            <div className="w-[20mm] flex-shrink-0 flex flex-col items-center">
              <div className="w-[20mm] h-[24mm] border border-gray-300 rounded overflow-hidden bg-gray-50 flex items-center justify-center">
                {data.photoUrl ? (
                  <img
                    src={data.photoUrl}
                    alt={data.fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center text-gray-400">
                    <div className="text-2xl">👤</div>
                    <p className="text-[5px]">3x4</p>
                  </div>
                )}
              </div>
            </div>

            {/* Dados Identificados */}
            <div className="flex-1 flex flex-col leading-[1.4] overflow-hidden" style={{ fontSize: `${fontSizeBody}px` }}>
              <div className="font-bold text-center mb-0.5 uppercase" style={{ color: headerColor, fontSize: `${fontSizeHeader}px` }}>
                Dados Identificados
              </div>

              <div className="space-y-[2px] flex-1">
                {data.showReligiousInstitution !== false && (
                  <div>
                    <span className="font-bold text-gray-600">Instituição Religiosa: </span>
                    <span className="text-gray-900" style={{ fontSize: `${fontSizeData}px` }}>{data.religiousInstitutionName}</span>
                  </div>
                )}
                {data.showPrisonUnits !== false && (
                  <div>
                    <span className="font-bold text-gray-600">Unidade(s): </span>
                    <span className="text-gray-900" style={{ fontSize: `${fontSizeData}px` }}>{data.prisonUnits}</span>
                  </div>
                )}
                <div>
                  <span className="font-bold text-gray-600">Nome do Credenciado: </span>
                  <span className="text-gray-900 font-semibold" style={{ fontSize: `${fontSizeData}px` }}>{data.fullName}</span>
                </div>
                <div>
                  <span className="font-bold text-gray-600">Documento ({data.documentType}): </span>
                  <span className="text-gray-900" style={{ fontSize: `${fontSizeData}px` }}>{data.documentNumber}</span>
                </div>
                {(data.showDocumentIssuer !== false || data.showDocumentIssueDate !== false) && (
                  <div className="flex gap-2">
                    {data.showDocumentIssuer !== false && (
                      <div>
                        <span className="font-bold text-gray-600">Órgão Emissor: </span>
                        <span className="text-gray-900" style={{ fontSize: `${fontSizeData}px` }}>{data.documentIssuer}</span>
                      </div>
                    )}
                    {data.showDocumentIssueDate !== false && (
                      <div>
                        <span className="font-bold text-gray-600">Data de Emissão: </span>
                        <span className="text-gray-900" style={{ fontSize: `${fontSizeData}px` }}>{formatDate(data.documentIssueDate)}</span>
                      </div>
                    )}
                  </div>
                )}
                {data.showAddress !== false && (
                  <div>
                    <span className="font-bold text-gray-600">Endereço: </span>
                    <span className="text-gray-900" style={{ fontSize: `${fontSizeData}px` }}>{data.address}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Rodapé da frente */}
          <div
            className="absolute bottom-0 left-0 right-0 text-white text-center py-0.5"
            style={{ backgroundColor: headerColor, fontSize: `${fontSizeBody - 1}px` }}
          >
            CREDENCIAL DE ASSISTÊNCIA RELIGIOSA
          </div>
        </div>

        {/* Indicação visual */}
        <div className="text-center text-xs text-gray-400 font-medium tracking-widest uppercase">
          — verso —
        </div>

        {/* ==================== VERSO DA CREDENCIAL ==================== */}
        <div
          className="w-[86mm] h-[54mm] mx-auto border-2 rounded-lg overflow-hidden shadow-lg relative"
          style={{ borderColor: headerColor }}
        >
          {/* Cabeçalho do Verso */}
          <div
            className="text-white px-3 py-1 text-center"
            style={{ backgroundColor: headerColor }}
          >
            <p className="font-bold tracking-wide uppercase" style={{ fontSize: `${fontSizeHeader}px` }}>
              Dados de Controle
            </p>
          </div>

          <div className="p-2.5 flex gap-2 h-[calc(54mm-20px)] leading-[1.5]" style={{ fontSize: `${fontSizeBody}px` }}>
            {/* Campos de Controle */}
            <div className="space-y-[3px] flex-1">
              {data.showRegistrationNumber !== false && (
                <div className="border-b border-gray-200 pb-[2px]">
                  <span className="font-bold text-gray-600">Nº do Cadastro: </span>
                  <span className="text-gray-900 font-semibold" style={{ color: headerColor, fontSize: `${fontSizeData}px` }}>
                    {data.registrationNumber}
                  </span>
                </div>
              )}

              {data.showRegistrationDate !== false && (
                <div className="border-b border-gray-200 pb-[2px]">
                  <span className="font-bold text-gray-600">Data de Cadastro: </span>
                  <span className="text-gray-900" style={{ fontSize: `${fontSizeData}px` }}>{formatDate(data.registrationDate)}</span>
                </div>
              )}

              <div className="border-b border-gray-200 pb-[2px]">
                <span className="font-bold text-gray-600">Tipo de Credencial: </span>
                <span className="text-gray-900" style={{ fontSize: `${fontSizeData}px` }}>
                  ({data.credentialType === "Coordenador(a)" ? "X" : " "}) Coordenador(a)
                  {" | "}
                  ({data.credentialType === "Supervisor(a)" ? "X" : " "}) Supervisor(a)
                  {" | "}
                  ({data.credentialType === "Membro" ? "X" : " "}) Membro
                </span>
              </div>

              {data.showCoordinatorName !== false && (
                <div className="border-b border-gray-200 pb-[2px]">
                  <span className="font-bold text-gray-600">Coordenador(a) Responsável: </span>
                  <span className="text-gray-900" style={{ fontSize: `${fontSizeData}px` }}>{data.coordinatorName}</span>
                </div>
              )}

              <div className="border-b border-gray-200 pb-[2px]">
                <span className="font-bold text-gray-600">Validade: </span>
                <span className="text-gray-900 font-semibold" style={{ fontSize: `${fontSizeData}px` }}>{formatDate(data.expiryDate)}</span>
              </div>

              {/* Assinatura */}
              {data.coordinatorSignatureSpace && (
                <div className="mt-auto pt-2">
                  <div className="border-t border-gray-400 pt-1 text-center">
                    <p className="text-gray-500" style={{ fontSize: `${fontSizeBody}px` }}>
                      Assinatura do Coordenador Responsável
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* QR Code */}
            {data.qrCodeData && (
              <div className="flex flex-col items-center justify-center w-[22mm] flex-shrink-0">
                <QRCodeSVG
                  value={data.qrCodeData}
                  size={80}
                  level="M"
                  includeMargin={false}
                />
                <p className="text-gray-500 text-center mt-1 leading-tight" style={{ fontSize: `${fontSizeBody - 1}px` }}>
                  Validação
                </p>
              </div>
            )}
          </div>

          {/* Rodapé do verso */}
          <div
            className="absolute bottom-0 left-0 right-0 text-white text-center py-0.5"
            style={{ backgroundColor: headerColor, fontSize: `${fontSizeBody - 1}px` }}
          >
            {data.footerText || "Credencial válida somente acompanhada de documento de identificação com foto"}
          </div>
        </div>
      </div>
    );
  }
);

MemberCredential.displayName = "MemberCredential";
