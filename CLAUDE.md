# CLAUDE.md - DSCM AI Agent System

This document provides essential guidance for AI assistants working with the DSCM (Digital Supply Chain Management) AI Agent codebase.

## Project Overview

DSCM is a multi-agent system for retail supply chain management that handles:
- Demand forecasting
- Assortment optimization
- Price optimization
- Planogram (shelf layout) optimization
- Procurement planning

The system is designed around **13 specialized agents** coordinated through a centralized task queue with dependency-based execution.

## Repository Structure

```
DSCM/
├── CLAUDE.md                           # This file
└── DSCM AI Agent产品开发文档.html       # Main product development document (React-based interactive docs)
```

The HTML file contains the complete system specification including:
- All agent definitions with system prompts
- Variable calibration table (口径表)
- Dependency topology
- State machine definitions
- Guardrail rules

## Architecture Overview

### Core Design Principles

1. **Single Orchestration Entry Point**: All agent execution is managed by the `coordinator` agent. Agents NEVER call each other directly.

2. **Dependency Topology Execution**: Tasks execute in topological order based on dependencies.

3. **Idempotency Guarantee**: Uses `idempotencyKey` + `dedupeWindow` (5 minutes) to prevent duplicate execution.

4. **Full Traceability**: `snapshotId` system enables tracing any result back to source data.

5. **State Machine Aggregation**: `store_plan_aggregator` waits for all required fields before emitting.

6. **Unified Calibration**: All variables have defined sources, formulas, refresh cycles, and missing value handling.

### Agent Categories

| Category | Agents | Purpose |
|----------|--------|---------|
| **Orchestration** | `coordinator`, `event_router` | Task scheduling and event parsing |
| **Data** | `feature_builder` | Feature engineering from raw data |
| **Scoring** | `calc_agent`, `normalize_agent` | Score calculation and normalization |
| **Guardrail** | `constraint_guardrail` | Constraint validation |
| **Forecast** | `forecast_agent` | Demand prediction |
| **Optimization** | `assortment_optimizer`, `price_optimizer`, `planogram_optimizer` | Business optimization |
| **Aggregation** | `store_plan_aggregator`, `demand_aggregation` | Result aggregation |
| **Output** | `procurement_plan` | External system integration |

### Execution Dependency Levels

```
L0: feature_builder (no dependencies)
L1: forecast_agent, calc_agent (depends on feature_builder)
L2: normalize_agent (depends on calc_agent)
L3: constraint_guardrail (depends on normalize_agent)
L4: assortment_optimizer (depends on constraint_guardrail)
L5: price_optimizer (depends on assortment_optimizer)
L6: planogram_optimizer (depends on price_optimizer)
L7: store_plan_aggregator (depends on planogram_optimizer + forecast_agent)
L8: demand_aggregation (depends on store_plan_aggregator)
L9: procurement_plan (depends on demand_aggregation)
```

## Key Concepts

### Task State Machine

```
PENDING → READY → RUNNING → COMPLETED/FAILED
```

- **PENDING**: Waiting for dependencies
- **READY**: Dependencies satisfied, awaiting execution
- **RUNNING**: Currently executing
- **COMPLETED**: Successfully finished
- **FAILED**: Failed (triggers retry or alert)

### Store Plan Aggregator State Machine

```
INIT → PARTIAL → READY → EMITTED
```

Required fields before emission:
- `assortmentPlan` (from assortment_optimizer)
- `pricingPlan` (from price_optimizer)
- `planogramPlan` (from planogram_optimizer)
- `forecastDemand` (from forecast_agent)

### Core Scoring Formula

```
Score_T = F × W_loc × W_time × P × featureLift × marginAdjust
```

Where:
- **F**: Base product score (1-10)
- **W_loc**: Location weight
- **W_time**: Time weight
- **P**: Promotion coefficient
- **featureLift**: Combined lift factor (weather × holiday × competitor)
- **marginAdjust**: Margin adjustment factor

### Key Variables (Calibration Table)

| Variable | Source | Refresh |
|----------|--------|---------|
| `salesVelocity` | `sum(sales_qty) / days_in_stock` | Daily |
| `seasonalityIndex` | `avg(this_week) / avg(same_week_last_year)` | Weekly |
| `weatherLift` | Config table lookup | Hourly (weather) |
| `holidayLift` | Config table lookup | Quarterly |
| `competitorGap` | `(competitor_price - our_price) / competitor_price` | Daily |
| `priceElasticity` | `%ΔSales / %ΔPrice` | Monthly |
| `grossDemand` | `baseDemand × seasonality × lifts` | Daily + event-driven |

### Event Types

1. `SALES_ANOMALY` - Sales deviation > 30%
2. `INVENTORY_ALERT` - Below safety stock
3. `COMPETITOR_PRICE_CHANGE` - Price change > 5%
4. `WEATHER_CHANGE` - Extreme weather forecast
5. `NEW_PRODUCT_LAUNCH` - New SKU in master data
6. `PROMOTION_START` - Promotion calendar trigger
7. `SCHEDULED_REFRESH` - Daily scheduled task

### Constraint Rules (Guardrails)

| Rule ID | Description | Severity |
|---------|-------------|----------|
| `MARGIN_FLOOR` | Margin rate ≥ category floor | ERROR |
| `MIN_ASSORTMENT` | Minimum SKU count per category | WARNING |
| `MUST_HAVE_SKU` | Required SKUs must be included | ERROR |
| `MAX_STOCK_VALUE` | Stock value ≤ maximum | WARNING |
| `SUPPLIER_CONSTRAINT` | Required suppliers per category | ERROR |
| `PRICE_CEILING` | Price ≤ category maximum | ERROR |

## Snapshot Traceability System

```
dataSnapshotId (raw data)
       ↓
featureSnapshotId (features)
       ↓
   ┌───┴───┬────────┐
   ↓       ↓        ↓
scoreSnap forecastSnap guardrail
   └───────┴────────┘
           ↓
      storePlan (planVersion)
```

All results can be traced back to:
- Original data (`dataSnapshotId`)
- Feature values (`featureSnapshotId`)
- Config versions (`ruleVersion`, `modelVersion`)
- Prompt versions (`promptVersion`)

## Development Guidelines

### When Adding New Agents

1. Define agent in the agents object with:
   - `id`, `name`, `category`, `color`, `icon`
   - `description`
   - `calls` (should be empty - coordinator manages calls)
   - `calledBy` (should include 'coordinator')
   - `inputs`, `outputs`
   - `dependencies` (list of agent IDs that must complete first)
   - `systemPrompt`

2. Update `DEPENDENCY_GRAPH` in coordinator's system prompt

3. Add to appropriate `dependencyLevels` entry

### When Modifying Scoring Logic

1. Update the calibration table entry
2. Update the formula in the relevant agent's system prompt
3. Ensure version fields are incremented
4. Document missing value handling

### When Adding Constraint Rules

1. Add rule definition to `constraint_guardrail` system prompt
2. Define severity level (CRITICAL, ERROR, WARNING)
3. Document the suggested action for violations

### Code Conventions

- **Language**: The documentation is in Chinese; maintain consistency
- **IDs**: Use snake_case for agent IDs and variable names
- **Snapshot IDs**: Format as `{type}_{date}_{hash}_{random}`
- **Idempotency Keys**: Format as `{eventType}_{entityId}_{timestamp_truncated_to_minute}`

## Testing Considerations

When testing the agent system:

1. **Unit test each agent** with mock inputs matching their input schema
2. **Test dependency chains** - ensure downstream agents handle upstream failures
3. **Test idempotency** - same idempotencyKey should return cached results
4. **Test state machine transitions** - especially PARTIAL → READY edge cases
5. **Test guardrails** - verify constraints are properly flagged

## Common Tasks

### Viewing the Interactive Documentation

Open `DSCM AI Agent产品开发文档.html` in a browser to view the interactive documentation with:
- Expandable agent details
- Calibration table browser
- State machine diagrams
- Guardrail rule reference

### Understanding Agent Communication Flow

1. External event arrives at `event_router`
2. `event_router` parses and returns `affectedScope` + `idempotencyKey`
3. `coordinator` receives parsed event, creates tasks based on dependencies
4. Tasks execute in topological order
5. Each agent reports completion status back to `coordinator`
6. `coordinator` triggers downstream agents when dependencies are met
7. `store_plan_aggregator` waits for all inputs before emitting
8. Final output goes to `procurement_plan` and external systems

### Debugging Tips

- Check `idempotencyKey` if seeing unexpected duplicate handling
- Check `snapshotRefs` in output to trace data lineage
- Check `violations[]` array for constraint failures
- Check state machine status if aggregation isn't emitting

## Risk Prevention Checklist

| Risk | Prevention Mechanism |
|------|---------------------|
| Duplicate execution | idempotencyKey + dedupeWindow |
| Race conditions | Coordinator topology scheduling |
| Data inconsistency | featureSnapshotId binding |
| Join timing errors | State machine aggregation |
| Calibration drift | Version fields + calibration table |
| Untraceability | snapshotRefs chain |
| Timeout handling | 30-minute alert threshold |
| Circular calls | procurement_plan doesn't callback coordinator |

## Version

Document version: 3.0
Last updated: 2026-02-04
