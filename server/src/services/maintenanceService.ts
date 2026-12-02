import { db } from '../db/database.js';

export interface IntervalStatus {
  id: string;
  vehicleId: string;
  categoryId: string;
  categoryName: string;
  customName: string | null;
  intervalKm: number | null;
  intervalMonths: number | null;
  lastServiceDate: string | null;
  lastServiceOdometer: number | null;
  currentOdometer: number;
  kmRemaining: number | null;
  daysRemaining: number | null;
  percentUsed: number;
  status: 'good' | 'warning' | 'overdue'; // green, amber, red
  triggerReason: 'distance' | 'time' | 'none';
  intervalType: 'recurring' | 'milestone';
  targetOdometer: number | null;
  targetDate: string | null;
  isCompleted: boolean;
}

export class MaintenanceService {
  /**
   * Evaluates the dual-trigger interval status for all maintenance items of a vehicle.
   */
  public static getVehicleMaintenanceStatus(vehicleId: string): IntervalStatus[] {
    // Get vehicle initial odometer and highest odometer across fuel, service, and telematics logs
    const vehicle = db.get<{ initial_odometer: number }>(
      'SELECT initial_odometer FROM vehicles WHERE id = ?',
      [vehicleId]
    );

    const maxFuel = db.get<{ max_odo: number | null }>(
      'SELECT MAX(odometer) as max_odo FROM fuel_entries WHERE vehicle_id = ?',
      [vehicleId]
    );
    const maxService = db.get<{ max_odo: number | null }>(
      'SELECT MAX(odometer) as max_odo FROM service_records WHERE vehicle_id = ?',
      [vehicleId]
    );
    const maxOdoLog = db.get<{ max_odo: number | null }>(
      'SELECT MAX(odometer) as max_odo FROM odometer_logs WHERE vehicle_id = ?',
      [vehicleId]
    );

    const currentOdometer = Math.max(
      vehicle?.initial_odometer || 0,
      maxFuel?.max_odo || 0,
      maxService?.max_odo || 0,
      maxOdoLog?.max_odo || 0
    );

    const intervals = db.query<any>(
      `SELECT m.*, c.name as category_name
       FROM maintenance_intervals m
       JOIN service_categories c ON c.id = m.category_id
       WHERE m.vehicle_id = ?
       ORDER BY c.name ASC`,
      [vehicleId]
    );

    const now = new Date();

    return intervals.map((interval) => {
      const intervalType: 'recurring' | 'milestone' =
        interval.interval_type === 'milestone' ? 'milestone' : 'recurring';
      const targetOdometer: number | null =
        interval.target_odometer !== null && interval.target_odometer !== undefined
          ? Number(interval.target_odometer)
          : null;
      const targetDate: string | null = interval.target_date || null;
      const isCompleted = Boolean(interval.is_completed);

      if (intervalType === 'milestone') {
        if (isCompleted) {
          return {
            id: interval.id,
            vehicleId: interval.vehicle_id,
            categoryId: interval.category_id,
            categoryName: interval.category_name,
            customName: interval.custom_name,
            intervalKm: interval.interval_km,
            intervalMonths: interval.interval_months,
            lastServiceDate: interval.last_service_date,
            lastServiceOdometer: interval.last_service_odometer,
            currentOdometer,
            kmRemaining: null,
            daysRemaining: null,
            percentUsed: 100,
            status: 'good' as const,
            triggerReason: 'none' as const,
            intervalType,
            targetOdometer,
            targetDate,
            isCompleted: true,
          };
        }

        let kmPercent = 0;
        let timePercent = 0;
        let kmRemaining: number | null = null;
        let daysRemaining: number | null = null;

        if (targetOdometer && targetOdometer > 0) {
          kmRemaining = Math.round(targetOdometer - currentOdometer);
          if (kmRemaining <= 0) {
            kmPercent = 100;
          } else {
            const rawBaseline = Number(interval.last_service_odometer ?? vehicle?.initial_odometer ?? 0);
            const baseline = rawBaseline < targetOdometer ? rawBaseline : 0;
            const span = Math.max(1, targetOdometer - baseline);
            kmPercent = Math.min(99, Math.max(0, ((currentOdometer - baseline) / span) * 100));
            if (kmRemaining <= 1500) {
              kmPercent = Math.max(kmPercent, 92);
            }
          }
        }

        if (targetDate) {
          const tDate = new Date(targetDate);
          if (!Number.isNaN(tDate.getTime())) {
            daysRemaining = Math.ceil((tDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            if (daysRemaining <= 0) {
              timePercent = 100;
            } else if (daysRemaining <= 30) {
              timePercent = 95;
            } else {
              const created = interval.created_at ? new Date(interval.created_at) : now;
              const totalSpan = Math.max(1, (tDate.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
              const elapsed = Math.max(0, (now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24));
              timePercent = Math.min(89, Math.max(0, (elapsed / totalSpan) * 100));
            }
          }
        }

        const percentUsed = Math.round(Math.max(kmPercent, timePercent));
        let triggerReason: 'distance' | 'time' | 'none' = 'none';
        if (kmPercent >= timePercent && kmPercent > 0) triggerReason = 'distance';
        else if (timePercent > kmPercent && timePercent > 0) triggerReason = 'time';

        let status: 'good' | 'warning' | 'overdue' = 'good';
        if (percentUsed >= 100) status = 'overdue';
        else if (percentUsed >= 90) status = 'warning';

        return {
          id: interval.id,
          vehicleId: interval.vehicle_id,
          categoryId: interval.category_id,
          categoryName: interval.category_name,
          customName: interval.custom_name,
          intervalKm: interval.interval_km,
          intervalMonths: interval.interval_months,
          lastServiceDate: interval.last_service_date,
          lastServiceOdometer: interval.last_service_odometer,
          currentOdometer,
          kmRemaining,
          daysRemaining,
          percentUsed,
          status,
          triggerReason,
          intervalType,
          targetOdometer,
          targetDate,
          isCompleted: false,
        };
      }

      let kmPercent = 0;
      let timePercent = 0;
      let kmRemaining: number | null = null;
      let daysRemaining: number | null = null;

      // Distance calculation
      if (interval.interval_km && interval.interval_km > 0) {
        let lastKm = interval.last_service_odometer;
        if (
          lastKm === null ||
          lastKm === undefined ||
          (Number(lastKm) === 0 && currentOdometer > interval.interval_km)
        ) {
          lastKm = (vehicle?.initial_odometer && Number(vehicle.initial_odometer) > 0)
            ? Number(vehicle.initial_odometer)
            : currentOdometer;
        }
        const kmDriven = Math.max(0, currentOdometer - Number(lastKm));
        kmPercent = (kmDriven / interval.interval_km) * 100;
        kmRemaining = interval.interval_km - kmDriven;
      }

      // Time calculation
      if (interval.interval_months && interval.interval_months > 0) {
        const lastDate = interval.last_service_date ? new Date(interval.last_service_date) : null;
        if (lastDate) {
          const diffMs = now.getTime() - lastDate.getTime();
          const daysPassed = Math.max(0, diffMs / (1000 * 60 * 60 * 24));
          const totalDaysInterval = interval.interval_months * 30.44;
          timePercent = (daysPassed / totalDaysInterval) * 100;
          daysRemaining = Math.round(totalDaysInterval - daysPassed);
        }
      }

      // Dual-trigger rule: "Whichever comes first" -> pick max %
      const percentUsed = Math.round(Math.max(kmPercent, timePercent));
      let triggerReason: 'distance' | 'time' | 'none' = 'none';
      if (kmPercent >= timePercent && kmPercent > 0) {
        triggerReason = 'distance';
      } else if (timePercent > kmPercent && timePercent > 0) {
        triggerReason = 'time';
      }

      let status: 'good' | 'warning' | 'overdue' = 'good';
      if (percentUsed >= 100) {
        status = 'overdue';
      } else if (percentUsed >= 90) {
        status = 'warning';
      }

      return {
        id: interval.id,
        vehicleId: interval.vehicle_id,
        categoryId: interval.category_id,
        categoryName: interval.category_name,
        customName: interval.custom_name,
        intervalKm: interval.interval_km,
        intervalMonths: interval.interval_months,
        lastServiceDate: interval.last_service_date,
        lastServiceOdometer: interval.last_service_odometer,
        currentOdometer,
        kmRemaining,
        daysRemaining,
        percentUsed,
        status,
        triggerReason,
        intervalType,
        targetOdometer,
        targetDate,
        isCompleted,
      };
    });
  }

  /**
   * Retrieves all overdue or upcoming maintenance alerts fleet-wide (including shared vehicles).
   */
  public static getAllFleetMaintenanceAlerts(userId: string): any[] {
    const vehicles = db.query<any>(
      `SELECT id, name, license_plate
       FROM vehicles
       WHERE (user_id = ? OR id IN (SELECT vehicle_id FROM vehicle_shares WHERE user_id = ?))
         AND status = 'active'`,
      [userId, userId]
    );

    const alerts: any[] = [];
    for (const v of vehicles) {
      const items = this.getVehicleMaintenanceStatus(v.id);
      for (const item of items) {
        if (item.status === 'warning' || item.status === 'overdue') {
          alerts.push({
            vehicleId: v.id,
            vehicleName: v.name,
            licensePlate: v.license_plate,
            categoryName: item.customName || item.categoryName,
            status: item.status,
            percentUsed: item.percentUsed,
            kmRemaining: item.kmRemaining,
            daysRemaining: item.daysRemaining,
            triggerReason: item.triggerReason,
          });
        }
      }
    }
    return alerts;
  }
}
