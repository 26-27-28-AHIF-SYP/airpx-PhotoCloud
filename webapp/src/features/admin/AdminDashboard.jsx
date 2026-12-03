import React from "react";
import { adminJobs, adminMetrics, adminResources, adminShareLinks } from "../../data/mockData.js";
import { AdminSection } from "../../components/AdminSection.jsx";
import { Icon } from "../../components/Icon.jsx";
import { AdminUsersPanel } from "./AdminUsersPanel.jsx";

function AdminDashboard({
  adminUsers,
  adminUserCount,
  selectedAdminUser,
  setSelectedAdminUser,
  adminSort,
  onSortChange,
  adminPage,
  setAdminPage,
  pagedAdminUsers,
  adminPageSize,
  onUpdateUser,
  onDeleteUser,
}) {
  const activeUsers = adminUsers.filter(
    (user) => !user.isSuspended && user.status !== "Offline",
  ).length;
  const offlineUsers = adminUsers.filter(
    (user) => !user.isSuspended && user.status === "Offline",
  ).length;
  const suspendedUsers = adminUsers.filter((user) => user.isSuspended).length;
  const userMetricChange = [
    `${activeUsers} aktiv`,
    `${offlineUsers} offline`,
    ...(suspendedUsers ? [`${suspendedUsers} gesperrt`] : []),
  ].join(" · ");

  return (
          <section aria-label="Admin-Übersicht" className="admin-content">
            <div className="admin-welcome" id="admin-overview">
              <div>
                <p>PRIVATER PHOTO-CLOUD-HOST</p>
                <h2>Dein Server läuft.</h2>
                <span>Systemstatus und aktuelle Aktivitäten auf einen Blick.</span>
              </div>
              <span className="host-online"><i /> Online <span>· seit 14 Tagen</span></span>
            </div>

            {!selectedAdminUser && <div className="admin-metrics">
              {adminMetrics.map((metric) => (
                <article className="admin-metric-card" key={metric.label}>
                  <span className="admin-metric-icon">
                    <Icon name={metric.icon} size={19} />
                  </span>
                  <span className="admin-metric-label">{metric.label}</span>
                  <strong>
                    {metric.label === "Nutzer" ? adminUserCount : metric.value}
                  </strong>
                  <span className="admin-metric-change">
                    {metric.label === "Nutzer" ? userMetricChange : metric.change}
                  </span>
                </article>
              ))}
            </div>}

            <div className="admin-overview-grid">
              <AdminUsersPanel
                adminUsers={adminUsers}
                adminPage={adminPage}
                adminPageSize={adminPageSize}
                adminSort={adminSort}
                onDeleteUser={onDeleteUser}
                onSortChange={onSortChange}
                onUpdateUser={onUpdateUser}
                pagedAdminUsers={pagedAdminUsers}
                selectedAdminUser={selectedAdminUser}
                setAdminPage={setAdminPage}
                setSelectedAdminUser={setSelectedAdminUser}
              />

              <AdminSection
                id="admin-storage"
                className="storage-panel"
                description="2,4 TB von 4 TB belegt"
                title="Speicherauslastung"
              >
                <div className="admin-storage-total">
                  <strong>2,4 <span>TB / 4 TB</span></strong>
                  <span>60 % belegt</span>
                </div>
                <div aria-label="Speicherbelegung: 60 Prozent" className="admin-storage-track" role="progressbar" aria-valuemax="100" aria-valuemin="0" aria-valuenow="60">
                  <span />
                </div>
                <div className="admin-storage-legend">
                  <span><i className="storage-used-dot" />Genutzt <strong>2,4 TB</strong></span>
                  <span><i className="storage-free-dot" />Frei <strong>1,6 TB</strong></span>
                </div>
              </AdminSection>

              <AdminSection
                id="admin-resources"
                className="admin-resources-panel"
                description="Ressourcenverbrauch des Hosts"
                title="Host-Auslastung"
              >
                <div className="admin-resource-list">
                  {adminResources.map((resource) => (
                    <div className="admin-resource-row" key={resource.label}>
                      <span className="admin-resource-heading">
                        <strong>{resource.label}</strong>
                        <span>{resource.value}</span>
                      </span>
                      <span className="admin-resource-detail">{resource.detail}</span>
                      <span
                        aria-label={`${resource.label}: ${resource.value}`}
                        className="admin-resource-track"
                        role="progressbar"
                        aria-valuemax="100"
                        aria-valuemin="0"
                        aria-valuenow={resource.percent}
                      >
                        <i className={resource.color} style={{ width: `${resource.percent}%` }} />
                      </span>
                    </div>
                  ))}
                </div>
              </AdminSection>

              <AdminSection
                badge={`${adminJobs.length} aktiv`}
                className="admin-jobs-panel"
                defaultOpen={false}
                description="Laufende Uploads und Synchronisierungen"
                id="admin-jobs"
                title="Aktuelle Jobs"
              >
                <div className="admin-jobs-list">
                  {adminJobs.map((job) => (
                    <div className="admin-job-row" key={job.id}>
                      <span className={`admin-job-icon ${job.color}`}>
                        <Icon name={job.icon} size={17} />
                      </span>
                      <span className="admin-job-main">
                        <span className="admin-job-heading">
                          <strong>{job.user}</strong>
                          <span>{job.amount}</span>
                        </span>
                        <span className="admin-job-detail">{job.detail}</span>
                        <span
                          aria-label={`${job.progress} Prozent abgeschlossen`}
                          className="admin-job-progress"
                          role="progressbar"
                          aria-valuemax="100"
                          aria-valuemin="0"
                          aria-valuenow={job.progress}
                        >
                          <i className={job.color} style={{ width: `${job.progress}%` }} />
                        </span>
                        <span className="admin-job-percent">{job.progress}% abgeschlossen</span>
                      </span>
                    </div>
                  ))}
                </div>
              </AdminSection>

              <AdminSection
                badge={`${adminShareLinks.length} aktiv`}
                className="admin-shares-panel"
                defaultOpen={false}
                description="Freigaben auf deinem Host"
                id="admin-shares"
                title="Aktive Share-Links"
              >
                <div className="admin-share-list">
                  {adminShareLinks.map((share) => (
                    <div className="admin-share-row" key={share.album}>
                      <span className="admin-share-icon"><Icon name="shared" size={16} /></span>
                      <span className="admin-share-main">
                        <strong>{share.album}</strong>
                        <span>{share.owner} · {share.access}</span>
                      </span>
                      <span className="admin-share-meta">
                        <strong>{share.views}</strong>
                        <span><i />{share.status}</span>
                      </span>
                    </div>
                  ))}
                </div>
              </AdminSection>
            </div>
          </section>
  );
}

export { AdminDashboard };
