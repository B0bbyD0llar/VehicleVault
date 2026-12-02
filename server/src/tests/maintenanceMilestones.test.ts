import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { db } from '../db/database.js';
import { initializeDatabase } from '../db/schema.js';
import { MaintenanceService } from '../services/maintenanceService.js';
import { MaintenanceController } from '../controllers/maintenanceController.js';

describe('Milestone Maintenance Intervals', () => {
  before(() => {
    initializeDatabase();
  });

  it('evaluates milestone warning, overdue, and completion states accurately', () => {
    const userId = crypto.randomUUID();
    const vehicleId = crypto.randomUUID();
    const categoryId = crypto.randomUUID();
    const now = new Date().toISOString();

    db.run(
      'INSERT INTO users (id, email, password_hash, role, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, `mile_${crypto.randomUUID().slice(0, 8)}@test.local`, 'hash', 'user', now, now]
    );
    db.run(
      'INSERT INTO vehicles (id, user_id, name, type, status, initial_odometer, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [vehicleId, userId, 'Milestone Car', 'car', 'active', 80000, now, now]
    );
    db.run(
      'INSERT INTO service_categories (id, name, is_preset) VALUES (?, ?, ?)',
      [categoryId, `Test Cat ${crypto.randomUUID().slice(0, 6)}`, 0]
    );

    // Log current odometer at 89000 via fuel_entries
    db.run(
      'INSERT INTO fuel_entries (id, vehicle_id, date, odometer, liters, price_per_liter, total_cost, is_full_tank, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [crypto.randomUUID(), vehicleId, '2026-12-01', 89000, 40, 2, 80, 1, now]
    );

    const warnId = crypto.randomUUID();
    const overdueId = crypto.randomUUID();

    // 90.000 km milestone -> 1000 km remaining -> warning
    db.run(
      `INSERT INTO maintenance_intervals (
        id, vehicle_id, category_id, custom_name, interval_type, target_odometer, target_date, is_completed, created_at
      ) VALUES (?, ?, ?, ?, 'milestone', ?, ?, 0, ?)`,
      [warnId, vehicleId, categoryId, '90.000 km / 6 jaar beurt', 90000, '2099-01-01', now]
    );

    // 88.000 km milestone -> already exceeded -> overdue
    db.run(
      `INSERT INTO maintenance_intervals (
        id, vehicle_id, category_id, custom_name, interval_type, target_odometer, target_date, is_completed, created_at
      ) VALUES (?, ?, ?, ?, 'milestone', ?, ?, 0, ?)`,
      [overdueId, vehicleId, categoryId, '88.000 km check', 88000, '2099-01-01', now]
    );

    const statuses = MaintenanceService.getVehicleMaintenanceStatus(vehicleId);
    const warnItem = statuses.find((s) => s.id === warnId);
    const overdueItem = statuses.find((s) => s.id === overdueId);

    assert.ok(warnItem);
    assert.equal(warnItem.intervalType, 'milestone');
    assert.equal(warnItem.status, 'warning');
    assert.equal(warnItem.kmRemaining, 1000);

    assert.ok(overdueItem);
    assert.equal(overdueItem.status, 'overdue');
    assert.equal(overdueItem.kmRemaining, -1000);

    // Completing the milestone via resetMatchedIntervals marks is_completed = 1 and status = 'good'
    MaintenanceController.resetMatchedIntervals(vehicleId, [overdueId], '2026-12-02', 89000);
    const afterComplete = MaintenanceService.getVehicleMaintenanceStatus(vehicleId).find((s) => s.id === overdueId);
    assert.ok(afterComplete);
    assert.equal(afterComplete.isCompleted, true);
    assert.equal(afterComplete.status, 'good');
  });
});
