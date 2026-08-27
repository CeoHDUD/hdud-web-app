// C:\HDUD_DATA\hdud-web-app\src\auth\ForgotPasswordPage.tsx

import { useNavigate } from "react-router-dom";
import {
  AuthButton,
  AuthCard,
  AuthFeedback,
  AuthLayout,
  AuthLogo,
} from "../components/auth";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();

  return (
    <AuthLayout>
      <AuthCard ariaLabel="Recuperação de senha HDUD">
        <AuthLogo
          title={<>Sua história continua<br />guardada com segurança.</>}
          subtitle="Recuperação de acesso"
        />
        <AuthFeedback>
          A recuperação de senha por e-mail estará disponível em breve. Nenhuma solicitação será perdida e nenhum link quebrado será apresentado enquanto o serviço não estiver ativo.
        </AuthFeedback>
        <AuthButton type="button" onClick={() => navigate("/login")} icon="→">
          Voltar para o Login
        </AuthButton>
        <div className="hdud-auth-footer">A identidade editorial da HDUD permanece presente em cada etapa da sua jornada.</div>
      </AuthCard>
    </AuthLayout>
  );
}
