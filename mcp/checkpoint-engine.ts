// TODO: Implement resumable workflow checkpoint persistence

export interface WorkflowCheckpoint {
  readonly id: string;
  readonly workflowId: string;
  readonly phase: string;
  readonly state: Record<string, unknown>;
  readonly pendingActions: readonly string[];
  readonly createdAt: string;
}

export class CheckpointEngine {
  saveCheckpoint(_workflowId: string, _phase: string, _state: Record<string, unknown>): WorkflowCheckpoint {
    // TODO: Serialize workflow state to .retrospect/checkpoints/<workflowId>.json
    throw new Error("CheckpointEngine.saveCheckpoint is not yet implemented");
  }

  loadCheckpoint(_workflowId: string): WorkflowCheckpoint | null {
    // TODO: Deserialize checkpoint from disk
    throw new Error("CheckpointEngine.loadCheckpoint is not yet implemented");
  }

  listCheckpoints(): WorkflowCheckpoint[] {
    // TODO: Read all checkpoints from .retrospect/checkpoints/
    throw new Error("CheckpointEngine.listCheckpoints is not yet implemented");
  }
}
