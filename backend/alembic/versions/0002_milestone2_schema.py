"""Milestone 2 schema: shipments, shipment_events, trips, tracking_logs, and vehicle GPS columns

Revision ID: 0002_milestone2_schema
Revises: 0001_initial_schema
Create Date: 2026-11-27 20:35:00.000000

"""
from alembic import op
import sqlalchemy as sa

revision = '0002_milestone2_schema'
down_revision = '0001_initial_schema'
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table('vehicles', schema=None) as batch_op:
        batch_op.add_column(sa.Column('current_lat', sa.Float(), nullable=True))
        batch_op.add_column(sa.Column('current_lng', sa.Float(), nullable=True))
        batch_op.add_column(sa.Column('current_speed', sa.Float(), nullable=False, server_default='0.0'))
        batch_op.add_column(sa.Column('last_tracked_at', sa.DateTime(), nullable=True))

    op.create_table(
        'trips',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('trip_number', sa.String(length=50), nullable=False),
        sa.Column('vehicle_id', sa.Integer(), nullable=True),
        sa.Column('driver_id', sa.Integer(), nullable=True),
        sa.Column('origin', sa.String(length=150), nullable=False),
        sa.Column('destination', sa.String(length=150), nullable=False),
        sa.Column('origin_lat', sa.Float(), nullable=True),
        sa.Column('origin_lng', sa.Float(), nullable=True),
        sa.Column('destination_lat', sa.Float(), nullable=True),
        sa.Column('destination_lng', sa.Float(), nullable=True),
        sa.Column('planned_departure', sa.DateTime(), nullable=False),
        sa.Column('actual_departure', sa.DateTime(), nullable=True),
        sa.Column('estimated_arrival', sa.DateTime(), nullable=True),
        sa.Column('actual_arrival', sa.DateTime(), nullable=True),
        sa.Column('distance_km', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('estimated_duration_min', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('trip_status', sa.String(length=50), nullable=False),
        sa.Column('route_type', sa.String(length=50), nullable=False),
        sa.Column('traffic_level', sa.String(length=30), nullable=False),
        sa.Column('route_waypoints_json', sa.Text(), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['vehicle_id'], ['vehicles.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['driver_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_trips_id'), 'trips', ['id'], unique=False)
    op.create_index(op.f('ix_trips_trip_number'), 'trips', ['trip_number'], unique=True)
    op.create_index(op.f('ix_trips_trip_status'), 'trips', ['trip_status'], unique=False)

    op.create_table(
        'shipments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('tracking_number', sa.String(length=50), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('customer_name', sa.String(length=150), nullable=False),
        sa.Column('customer_contact', sa.String(length=100), nullable=False),
        sa.Column('pickup_location', sa.String(length=150), nullable=False),
        sa.Column('delivery_location', sa.String(length=150), nullable=False),
        sa.Column('pickup_lat', sa.Float(), nullable=True),
        sa.Column('pickup_lng', sa.Float(), nullable=True),
        sa.Column('delivery_lat', sa.Float(), nullable=True),
        sa.Column('delivery_lng', sa.Float(), nullable=True),
        sa.Column('package_type', sa.String(length=80), nullable=False),
        sa.Column('weight_kg', sa.Float(), nullable=False),
        sa.Column('priority', sa.String(length=30), nullable=False),
        sa.Column('assigned_vehicle_id', sa.Integer(), nullable=True),
        sa.Column('assigned_driver_id', sa.Integer(), nullable=True),
        sa.Column('trip_id', sa.Integer(), nullable=True),
        sa.Column('status', sa.String(length=50), nullable=False),
        sa.Column('expected_delivery_at', sa.DateTime(), nullable=True),
        sa.Column('estimated_delivery_at', sa.DateTime(), nullable=True),
        sa.Column('actual_delivery_at', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['assigned_vehicle_id'], ['vehicles.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['assigned_driver_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['trip_id'], ['trips.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_shipments_id'), 'shipments', ['id'], unique=False)
    op.create_index(op.f('ix_shipments_tracking_number'), 'shipments', ['tracking_number'], unique=True)
    op.create_index(op.f('ix_shipments_status'), 'shipments', ['status'], unique=False)
    op.create_index(op.f('ix_shipments_priority'), 'shipments', ['priority'], unique=False)

    op.create_table(
        'shipment_events',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('shipment_id', sa.Integer(), nullable=False),
        sa.Column('previous_status', sa.String(length=50), nullable=True),
        sa.Column('new_status', sa.String(length=50), nullable=False),
        sa.Column('timestamp', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column('updated_by_id', sa.Integer(), nullable=True),
        sa.Column('updated_by_name', sa.String(length=150), nullable=True),
        sa.Column('location', sa.String(length=150), nullable=True),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.ForeignKeyConstraint(['shipment_id'], ['shipments.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['updated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_shipment_events_id'), 'shipment_events', ['id'], unique=False)
    op.create_index(op.f('ix_shipment_events_shipment_id'), 'shipment_events', ['shipment_id'], unique=False)

    op.create_table(
        'tracking_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('vehicle_id', sa.Integer(), nullable=False),
        sa.Column('trip_id', sa.Integer(), nullable=True),
        sa.Column('latitude', sa.Float(), nullable=False),
        sa.Column('longitude', sa.Float(), nullable=False),
        sa.Column('speed_kmh', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('route_progress_pct', sa.Float(), nullable=False, server_default='0.0'),
        sa.Column('eta_minutes', sa.Float(), nullable=True),
        sa.Column('traffic_level', sa.String(length=30), nullable=False, server_default='Moderate'),
        sa.Column('tracking_status', sa.String(length=50), nullable=False, server_default='Simulated Active'),
        sa.Column('is_simulated', sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column('recorded_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['vehicle_id'], ['vehicles.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['trip_id'], ['trips.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_tracking_logs_id'), 'tracking_logs', ['id'], unique=False)
    op.create_index(op.f('ix_tracking_logs_vehicle_id'), 'tracking_logs', ['vehicle_id'], unique=False)
    op.create_index(op.f('ix_tracking_logs_trip_id'), 'tracking_logs', ['trip_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_tracking_logs_trip_id'), table_name='tracking_logs')
    op.drop_index(op.f('ix_tracking_logs_vehicle_id'), table_name='tracking_logs')
    op.drop_index(op.f('ix_tracking_logs_id'), table_name='tracking_logs')
    op.drop_table('tracking_logs')

    op.drop_index(op.f('ix_shipment_events_shipment_id'), table_name='shipment_events')
    op.drop_index(op.f('ix_shipment_events_id'), table_name='shipment_events')
    op.drop_table('shipment_events')

    op.drop_index(op.f('ix_shipments_priority'), table_name='shipments')
    op.drop_index(op.f('ix_shipments_status'), table_name='shipments')
    op.drop_index(op.f('ix_shipments_tracking_number'), table_name='shipments')
    op.drop_index(op.f('ix_shipments_id'), table_name='shipments')
    op.drop_table('shipments')

    op.drop_index(op.f('ix_trips_trip_status'), table_name='trips')
    op.drop_index(op.f('ix_trips_trip_number'), table_name='trips')
    op.drop_index(op.f('ix_trips_id'), table_name='trips')
    op.drop_table('trips')

    with op.batch_alter_table('vehicles', schema=None) as batch_op:
        batch_op.drop_column('last_tracked_at')
        batch_op.drop_column('current_speed')
        batch_op.drop_column('current_lng')
        batch_op.drop_column('current_lat')
