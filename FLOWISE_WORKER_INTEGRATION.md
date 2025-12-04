# Flobyte Worker Integration

## Summary

✅ **Flobyte execution now uses the worker/queue pattern like Activepieces flows**

## Changes Made

### 1. Added Flobyte Job Type
- Added `EXECUTE_FLOBYTE_FLOW` to `WorkerJobType` enum
- Created `ExecuteFlobyteFlowJobData` type definition
- Added priority handling for Flobyte jobs

### 2. Created Flobyte Job Executor
- **Location**: `packages/server/worker/src/lib/consume/executors/flobyte-flow-job-executor.ts`
- Initializes Flobyte services (execution, nodes pool, variables, chat history)
- Executes Flobyte flows in the worker process
- Handles synchronous and asynchronous execution

### 3. Updated Job Consumer
- Added `EXECUTE_FLOBYTE_FLOW` case to job consumer
- Routes Flobyte jobs to the Flobyte executor

### 4. Updated Flobyte Controller
- **Non-streaming executions**: Now queue jobs to worker instead of executing directly
- **Streaming executions**: Still execute in API (SSE requires keeping connection open)
- **Synchronous execution**: Uses `engineResponseWatcher` to wait for results
- **Asynchronous execution**: Returns immediately after queuing

## Architecture

### Execution Flow

**Before (Direct Execution)**:
```
API Request → FlobyteExecutionService.executeFlow() → Result
```

**After (Worker Pattern)**:
```
API Request → Queue Job → Worker → FlobyteExecutionService.executeFlow() → Result
```

### Benefits

1. **Scalability**: Execution happens in worker processes, not blocking API
2. **Consistency**: Same pattern as Activepieces flows
3. **Resource Management**: Better isolation and resource limits
4. **Async Support**: Can handle long-running flows without blocking

### Limitations

1. **Streaming**: Streaming executions still run in API (SSE requires open connection)
2. **Worker Dependencies**: Worker needs access to Flobyte services (handled via dynamic imports)

## Testing

To test the worker integration:

1. **Async Execution**:
   ```bash
   POST /v1/flobyte/flows/:id/run
   { "async": true, "question": "Hello" }
   ```
   Should return immediately with `{ success: true, message: "Flow execution queued" }`

2. **Sync Execution**:
   ```bash
   POST /v1/flobyte/flows/:id/run
   { "async": false, "question": "Hello" }
   ```
   Should wait for result and return it

3. **Streaming**:
   ```bash
   POST /v1/flobyte/flows/:id/stream
   { "question": "Hello", "streaming": true }
   ```
   Still executes in API (SSE connection)

## Notes

- Worker executor uses dynamic imports to load Flobyte services
- Services are initialized per worker process (not per job)
- Socket server is not available in worker (WebSocket updates won't work in worker context)
- Chat history and variables work correctly in worker context

