import { useSwarmStore } from '@/store/useSwarmStore';

/**
 * Plays a crisp 14-second scripted disaster narrative:
 * 1. Hazard appears -> 2. SOS spike -> 3. Agents debate -> 4. Reroute -> 5. Delivery complete -> 6. Resilience Score shown.
 */
export function startScriptedDemo(onFinish?: () => void) {
  const store = useSwarmStore.getState();
  store.loadScenario('flash-flood');
  store.setAutonomyLevel('autonomous');
  store.setPlaying(false);

  const steps: Array<{ delayMs: number; step: number; label: string; run: () => void }> = [
    {
      delayMs: 100,
      step: 1,
      label: '1/6 • Flash Flood Hazard Cell Detected',
      run: () => {
        useSwarmStore.getState().triggerDisasterSpike();
      },
    },
    {
      delayMs: 2200,
      step: 2,
      label: '2/6 • Citizen SOS Spike Triaged (Priority-1)',
      run: () => {
        useSwarmStore.getState().submitCitizenSos({
          citizenName: 'Kaveri Layout Clinic',
          phone: '+91-98451-77889',
          lat: 12.936,
          lng: 77.658,
          category: 'medical',
          peopleCount: 18,
          vulnerableCount: 7,
          medicalSeverity: 5,
          note: 'Floodwater cutting off dialysis wing; urgent oxygen & insulin.',
          language: 'en',
        });
      },
    },
    {
      delayMs: 4400,
      step: 3,
      label: '3/6 • Swarm Debate: Route Safety & Fleet Negotiating',
      run: () => {
        useSwarmStore.getState().stepTick();
        useSwarmStore.getState().stepTick();
      },
    },
    {
      delayMs: 6800,
      step: 4,
      label: '4/6 • Expanding Flood Triggers Autonomous Reroute',
      run: () => {
        useSwarmStore.getState().stepTick();
        useSwarmStore.getState().stepTick();
      },
    },
    {
      delayMs: 9200,
      step: 5,
      label: '5/6 • Relief Convoy Arriving & Completing Delivery',
      run: () => {
        for (let i = 0; i < 4; i++) useSwarmStore.getState().stepTick();
      },
    },
    {
      delayMs: 11800,
      step: 6,
      label: '6/6 • Swarm Delivery Complete — Resilience Score Updated',
      run: () => {
        const s = useSwarmStore.getState();
        s.addNotification({
          title: 'Demo Complete: Swarm Resilience Verified',
          message: `Resilience Score ${s.metrics.resilienceScore}/100 • ${s.metrics.routesReplanned} auto-reroutes • ${s.metrics.avgResponseTimeMin}m avg ETA.`,
          severity: 'success',
        });
        s.setDemoState({
          active: false,
          step: 6,
          label: 'Demo Complete',
        });
        onFinish?.();
      },
    },
  ];

  steps.forEach((item) => {
    setTimeout(() => {
      useSwarmStore.getState().setDemoState({
        active: item.step < 6,
        step: item.step,
        label: item.label,
      });
      item.run();
    }, item.delayMs);
  });
}

