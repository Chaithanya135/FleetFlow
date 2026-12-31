"""Milestone 3 schema: maintenance_records, alerts, driver_profiles, driver_attendance, fuel_records

Revision ID: 0003_milestone3_schema
Revises: 0002_milestone2_schema
Create Date: 2026-12-12 16:30:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '0003_milestone3_schema'
down_revision = '0002_milestone2_schema'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        'maintenance_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('maintenance_code', sa.String(length=50), nullable=False),
        sa.Column('vehicle_id', sa.Integer(), nullable=False),
        sa.Column('category', sa.String(length=80), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('service_provider', sa.String(length=150), nullable=False),
        sa.Column('scheduled_date', sa.Date(), nullable=False),
        sa.Column('service_date', sa.Date(), nullable=True),
        sa.Column('completed_date', sa.Date(), nullable=True),
        sa.Column('estimated_cost', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('actual_cost', sa.Float(), nullable=True),
        sa.Column('odometer_reading', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('priority', sa.String(length=30), nullable=False),
        sa.Column('status', sa.String(length=40), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['vehicle_id'], ['vehicles.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_maintenance_records_id'), 'maintenance_records', ['id'], unique=False)
    op.create_index(op.f('ix_maintenance_records_maintenance_code'), 'maintenance_records', ['maintenance_code'], unique=True)
    op.create_index(op.f('ix_maintenance_records_vehicle_id'), 'maintenance_records', ['vehicle_id'], unique=False)
    op.create_index(op.f('ix_maintenance_records_status'), 'maintenance_records', ['status'], unique=False)

    op.create_table(
        'alerts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('alert_type', sa.String(length=80), nullable=False),
        sa.Column('vehicle_id', sa.Integer(), nullable=True),
        sa.Column('maintenance_id', sa.Integer(), nullable=True),
        sa.Column('driver_id', sa.Integer(), nullable=True),
        sa.Column('severity', sa.String(length=30), nullable=False),
        sa.Column('message', sa.Text(), nullable=False),
        sa.Column('is_read', sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['vehicle_id'], ['vehicles.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['maintenance_id'], ['maintenance_records.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['driver_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_alerts_id'), 'alerts', ['id'], unique=False)
    op.create_index(op.f('ix_alerts_alert_type'), 'alerts', ['alert_type'], unique=False)
    op.create_index(op.f('ix_alerts_severity'), 'alerts', ['severity'], unique=False)
    op.create_index(op.f('ix_alerts_is_read'), 'alerts', ['is_read'], unique=False)

    op.create_table(
        'driver_profiles',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('user_id', sa.Integer(), nullable=False),
        sa.Column('driver_code', sa.String(length=50), nullable=False),
        sa.Column('license_number', sa.String(length=80), nullable=False),
        sa.Column('license_expiry_date', sa.Date(), nullable=False),
        sa.Column('phone', sa.String(length=40), nullable=False),
        sa.Column('experience_years', sa.Float(), nullable=False, server_default='1.0'),
        sa.Column('availability_status', sa.String(length=40), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_driver_profiles_id'), 'driver_profiles', ['id'], unique=False)
    op.create_index(op.f('ix_driver_profiles_user_id'), 'driver_profiles', ['user_id'], unique=True)
    op.create_index(op.f('ix_driver_profiles_driver_code'), 'driver_profiles', ['driver_code'], unique=True)

    op.create_table(
        'driver_attendance',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('driver_id', sa.Integer(), nullable=False),
        sa.Column('attendance_date', sa.Date(), nullable=False),
        sa.Column('status', sa.String(length=30), nullable=False),
        sa.Column('check_in_time', sa.String(length=20), nullable=True),
        sa.Column('check_out_time', sa.String(length=20), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['driver_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_driver_attendance_id'), 'driver_attendance', ['id'], unique=False)
    op.create_index(op.f('ix_driver_attendance_driver_id'), 'driver_attendance', ['driver_id'], unique=False)
    op.create_index(op.f('ix_driver_attendance_attendance_date'), 'driver_attendance', ['attendance_date'], unique=False)

    op.create_table(
        'fuel_records',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('record_code', sa.String(length=50), nullable=False),
        sa.Column('vehicle_id', sa.Integer(), nullable=False),
        sa.Column('fuel_type', sa.String(length=40), nullable=False),
        sa.Column('quantity_liters', sa.Float(), nullable=False),
        sa.Column('fuel_cost', sa.Float(), nullable=False),
        sa.Column('fuel_date', sa.Date(), nullable=False),
        sa.Column('odometer_reading', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('fuel_station', sa.String(length=150), nullable=False),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['vehicle_id'], ['vehicles.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
    )
    op.create_index(op.f('ix_fuel_records_id'), 'fuel_records', ['id'], unique=False)
    op.create_index(op.f('ix_fuel_records_record_code'), 'fuel_records', ['record_code'], unique=True)
    op.create_index(op.f('ix_fuel_records_vehicle_id'), 'fuel_records', ['vehicle_id'], unique=False)
    op.create_index(op.f('ix_fuel_records_fuel_date'), 'fuel_records', ['fuel_date'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_fuel_records_fuel_date'), table_name='fuel_records')
    op.drop_index(op.f('ix_fuel_records_vehicle_id'), table_name='fuel_records')
    op.drop_index(op.f('ix_fuel_records_record_code'), table_name='fuel_records')
    op.drop_index(op.f('ix_fuel_records_id'), table_name='fuel_records')
    op.drop_table('fuel_records')

    op.drop_index(op.f('ix_driver_attendance_attendance_date'), table_name='driver_attendance')
    op.drop_index(op.f('ix_driver_attendance_driver_id'), table_name='driver_attendance')
    op.drop_index(op.f('ix_driver_attendance_id'), table_name='driver_attendance')
    op.drop_table('driver_attendance')

    op.drop_index(op.f('ix_driver_profiles_driver_code'), table_name='driver_profiles')
    op.drop_index(op.f('ix_driver_profiles_user_id'), table_name='driver_profiles')
    op.drop_index(op.f('ix_driver_profiles_id'), table_name='driver_profiles')
    op.drop_table('driver_profiles')

    op.drop_index(op.f('ix_alerts_is_read'), table_name='alerts')
    op.drop_index(op.f('ix_alerts_severity'), table_name='alerts')
    op.drop_index(op.f('ix_alerts_alert_type'), table_name='alerts')
    op.drop_index(op.f('ix_alerts_id'), table_name='alerts')
    op.drop_table('alerts')

    op.drop_index(op.f('ix_maintenance_records_status'), table_name='maintenance_records')
    op.drop_index(op.f('ix_maintenance_records_vehicle_id'), table_name='maintenance_records')
    op.drop_index(op.f('ix_maintenance_records_maintenance_code'), table_name='maintenance_records')
    op.drop_index(op.f('ix_maintenance_records_id'), table_name='maintenance_records')
    op.drop_table('maintenance_records')
