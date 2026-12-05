
import { useSession } from "../../../../hooks/useSession";
import styles from "./Home.module.css";
import HospitalizedPanel from "./HospitalizedPanel";

export const Home = () => {
  const { companySelect, cliente } = useSession();

  return (
    <div className={styles.page}>
      <div className={styles.banner}>
        <span className={styles.bannerIcon}>👋</span>
        <div className={styles.bannerContent}>
          <h1 className={styles.bannerTitle}>
            ¡Bienvenido{cliente?.firstName ? `, ${cliente.firstName}` : ""}!
            <span className={styles.mockBadge}>Esta página es un mock</span>
          </h1>
          <p className={styles.bannerSubtitle}>
            Bienvenido a  <strong>{companySelect?.name}</strong>. Aquí tienes
            un resumen de tu espacio de trabajo.
          </p>
        </div>
      </div>

      {/* Primera sección: pacientes hospitalizados */}
      <HospitalizedPanel />
    </div>
  );
};

export default Home;
