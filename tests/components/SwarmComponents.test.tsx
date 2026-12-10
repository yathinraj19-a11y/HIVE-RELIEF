import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApprovalModal } from '@/components/ApprovalModal';
import { AgentStatusList } from '@/components/command-center/AgentStatusList';
import { SwarmDebateFeed } from '@/components/command-center/SwarmDebateFeed';
import { SosForm } from '@/components/sos/SosForm';
import { INITIAL_AGENT_STATES } from '@/lib/agents/swarmAgents';
import { useSwarmStore } from '@/store/useSwarmStore';

describe('Swarm UI Components', () => {
  beforeEach(() => {
    useSwarmStore.getState().loadScenario('flash-flood');
  });

  it('validates SosForm inputs and submits valid sanitized data', async () => {
    const user = userEvent.setup();
    const onSubmitValid = vi.fn();
    const onStatusMessage = vi.fn();

    render(
      <SosForm
        lang="en"
        lowBandwidth={false}
        onStatusMessage={onStatusMessage}
        onSubmitValid={onSubmitValid}
      />
    );

    // Submit empty form -> expect validation alerts
    await user.click(screen.getByRole('button', { name: /send emergency sos/i }));
    expect(screen.getByText(/please enter a name/i)).toBeInTheDocument();
    expect(screen.getByText(/valid phone number/i)).toBeInTheDocument();
    expect(onSubmitValid).not.toHaveBeenCalled();

    // Fill valid inputs and submit
    await user.type(screen.getByLabelText(/your name/i), 'Rohan Kulkarni');
    await user.type(screen.getByLabelText(/phone number/i), '+91 98450 22334');
    await user.type(screen.getByLabelText(/situation details/i), 'Need potable water urgently');
    await user.click(screen.getByRole('button', { name: /send emergency sos/i }));

    expect(onSubmitValid).toHaveBeenCalledTimes(1);
    expect(onSubmitValid.mock.calls[0][0].citizenName).toBe('Rohan Kulkarni');
  });

  it('renders all 6 AgentStatusList cards with non-color status badges', () => {
    render(<AgentStatusList agents={Object.values(INITIAL_AGENT_STATES)} tick={4} />);

    expect(screen.getByText('Weather Sentinel')).toBeInTheDocument();
    expect(screen.getByText('Fleet Tracker')).toBeInTheDocument();
    expect(screen.getByText('Inventory Scout')).toBeInTheDocument();
    expect(screen.getByText('Needs Triage')).toBeInTheDocument();
    expect(screen.getByText('Route Safety')).toBeInTheDocument();
    expect(screen.getByText('Orchestrator')).toBeInTheDocument();
    expect(screen.getAllByText(/▲ Acting|◆ Reasoning|● Sensing/).length).toBeGreaterThan(0);
  });

  it('renders SwarmDebateFeed messages and triggers Explainability callback', async () => {
    const user = userEvent.setup();
    const onExplain = vi.fn();
    const msgs = useSwarmStore.getState().debateMessages.filter((m) => m.explanation);
    expect(msgs.length).toBeGreaterThan(0);

    render(<SwarmDebateFeed messages={msgs} totalCount={msgs.length} onExplain={onExplain} />);

    const explainButtons = screen.getAllByRole('button', { name: /explain this decision/i });
    await user.click(explainButtons[0]);
    expect(onExplain).toHaveBeenCalledTimes(1);
  });

  it('renders ApprovalModal when a pending_approval order exists and approves it', async () => {
    const user = userEvent.setup();
    // Ensure a pending_approval order exists in store
    const s = useSwarmStore.getState();
    const firstOrder = s.orders[0];
    useSwarmStore.setState({
      orders: [{ ...firstOrder, status: 'pending_approval', approvalReason: 'High risk flood crossing' }],
    });

    render(<ApprovalModal />);

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByText(/High risk flood crossing/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /approve dispatch/i }));
    const updated = useSwarmStore.getState().orders[0];
    expect(updated.status).toBe('in_transit');
  });
});

