// ============================================================
// VirtualLab-HIL — Comprehensive Built-in Laboratory Presets
// ============================================================

import type { ComponentInstance } from '@/types/circuit';
import type { Node, Edge } from '@xyflow/react';

export interface PresetDefinition {
  id: string;
  name: string;
  category: 'analog' | 'digital' | 'power' | 'semiconductors';
  description: string;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  tags?: string[];
  theory?: {
    overview: string;
    formulas?: string[];
    expectedResults: string;
    suggestedExperiments?: string[];
  };
  data: {
    components: Record<string, ComponentInstance>;
    nodes: Node[];
    edges: Edge[];
  };
}

export const PRESET_CIRCUITS: Record<string, PresetDefinition> = {
  "rc_low_pass_filter": {
    "id": "rc_low_pass_filter",
    "name": "RC Low-Pass Filter",
    "category": "analog",
    "description": "First-order passive RC low-pass filter demonstrating 3dB cutoff frequency (fc ≈ 159 Hz) and phase lag.",
    "difficulty": "Beginner",
    "tags": [
      "Passives",
      "Filters",
      "AC Analysis"
    ],
    "theory": {
      "overview": "Passes frequencies below cutoff fc = 1/(2πRC) and attenuates higher frequencies by -20 dB/decade.",
      "formulas": [
        "f_c = \\frac{1}{2\\pi R C} = \\frac{1}{2\\pi (1\\text{k}\\Omega)(1\\mu\\text{F})} \\approx 159.15\\text{ Hz}",
        "|H(j\\omega)| = \\frac{1}{\\sqrt{1 + (\\omega R C)^2}}",
        "\\phi = -\\arctan(\\omega R C)"
      ],
      "expectedResults": "Vin = 5Vpk at 10Hz produces clean Vout ≈ 4.99Vpk with minimal phase lag (-3.6°). Sweeping to 1kHz drops Vout to <0.8Vpk.",
      "suggestedExperiments": [
        "Set frequency to 159 Hz to verify output drops to 70.7% (3.53V).",
        "Test square wave input to observe exponential RC integration."
      ]
    },
    "data": {
      "components": {
        "ac_source": {
          "id": "ac_source",
          "kind": "ac_voltage",
          "label": "AC Source (5V 10Hz)",
          "params": {
            "voltage": 5,
            "frequency": 10,
            "amplitude": 5,
            "waveform": "sine"
          }
        },
        "r1": {
          "id": "r1",
          "kind": "resistor",
          "label": "Resistor R (1kΩ)",
          "params": {
            "resistance": 1000
          }
        },
        "c1": {
          "id": "c1",
          "kind": "capacitor",
          "label": "Capacitor C (1µF)",
          "params": {
            "capacitance": 0.000001,
            "rotation": 90
          }
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        },
        "scope_in": {
          "id": "scope_in",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Vin)",
          "params": {
            "scopeChannel": 1
          }
        },
        "scope_out": {
          "id": "scope_out",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Vout)",
          "params": {
            "scopeChannel": 2
          }
        }
      },
      "nodes": [
        {
          "id": "ac_source",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_source",
            "kind": "ac_voltage",
            "label": "AC Source (5V 10Hz)",
            "params": {
              "voltage": 5,
              "frequency": 10,
              "amplitude": 5,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "r1",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r1",
            "kind": "resistor",
            "label": "Resistor R (1kΩ)",
            "params": {
              "resistance": 1000
            }
          }
        },
        {
          "id": "c1",
          "type": "customComponent",
          "position": {
            "x": 580,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "c1",
            "kind": "capacitor",
            "label": "Capacitor C (1µF)",
            "params": {
              "capacitance": 0.000001,
              "rotation": 90
            }
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 420
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        },
        {
          "id": "scope_in",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_in",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Vin)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "scope_out",
          "type": "customComponent",
          "position": {
            "x": 580,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_out",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Vout)",
            "params": {
              "scopeChannel": 2
            }
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "ac_source",
          "target": "r1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "r1",
          "target": "c1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "c1",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "ac_source",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "scope_in",
          "target": "ac_source",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "scope_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "scope_out",
          "target": "c1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "scope_out",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "rc_high_pass_filter": {
    "id": "rc_high_pass_filter",
    "name": "RC High-Pass Filter",
    "category": "analog",
    "description": "First-order passive RC high-pass filter demonstrating DC blocking and high-frequency passage.",
    "difficulty": "Beginner",
    "tags": [
      "Passives",
      "Filters",
      "AC Coupling"
    ],
    "theory": {
      "overview": "Blocks DC and low frequencies while passing high frequencies with minimal loss above fc.",
      "formulas": [
        "f_c = \\frac{1}{2\\pi R C} \\approx 159.15\\text{ Hz}",
        "|H(j\\omega)| = \\frac{\\omega R C}{\\sqrt{1 + (\\omega R C)^2}}",
        "\\phi = 90^\\circ - \\arctan(\\omega R C)"
      ],
      "expectedResults": "At 10 Hz (well below cutoff 159 Hz), Vout is heavily attenuated to ~0.31 Vpk with +86.4° phase lead. At 1 kHz, Vout passes with full 4.93 Vpk amplitude.",
      "suggestedExperiments": [
        "Observe the phase lead on the oscilloscope.",
        "Add a DC offset to the AC voltage source and verify Vout has 0V DC offset."
      ]
    },
    "data": {
      "components": {
        "ac_source": {
          "id": "ac_source",
          "kind": "ac_voltage",
          "label": "AC Source (5V 10Hz)",
          "params": {
            "voltage": 5,
            "frequency": 10,
            "amplitude": 5,
            "waveform": "sine"
          }
        },
        "c1": {
          "id": "c1",
          "kind": "capacitor",
          "label": "Capacitor C (1µF)",
          "params": {
            "capacitance": 0.000001
          }
        },
        "r1": {
          "id": "r1",
          "kind": "resistor",
          "label": "Resistor R (1kΩ)",
          "params": {
            "resistance": 1000,
            "rotation": 90
          }
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        },
        "scope_in": {
          "id": "scope_in",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Vin)",
          "params": {
            "scopeChannel": 1
          }
        },
        "scope_out": {
          "id": "scope_out",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Vout)",
          "params": {
            "scopeChannel": 2
          }
        }
      },
      "nodes": [
        {
          "id": "ac_source",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_source",
            "kind": "ac_voltage",
            "label": "AC Source (5V 10Hz)",
            "params": {
              "voltage": 5,
              "frequency": 10,
              "amplitude": 5,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "c1",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "c1",
            "kind": "capacitor",
            "label": "Capacitor C (1µF)",
            "params": {
              "capacitance": 0.000001
            }
          }
        },
        {
          "id": "r1",
          "type": "customComponent",
          "position": {
            "x": 580,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r1",
            "kind": "resistor",
            "label": "Resistor R (1kΩ)",
            "params": {
              "resistance": 1000,
              "rotation": 90
            }
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 420
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        },
        {
          "id": "scope_in",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_in",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Vin)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "scope_out",
          "type": "customComponent",
          "position": {
            "x": 580,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_out",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Vout)",
            "params": {
              "scopeChannel": 2
            }
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "ac_source",
          "target": "c1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "c1",
          "target": "r1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "r1",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "ac_source",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "scope_in",
          "target": "ac_source",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "scope_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "scope_out",
          "target": "r1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "scope_out",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "rc_integrator_step": {
    "id": "rc_integrator_step",
    "name": "RC Integrator & Pulse Shaper",
    "category": "analog",
    "description": "Passive RC integrator with square wave pulse excitation creating exponential charging curves.",
    "difficulty": "Beginner",
    "tags": [
      "Transient",
      "Pulse Shaper",
      "Integrator"
    ],
    "theory": {
      "overview": "When square pulses excite an RC circuit with τ = RC, the capacitor voltage integrates the square wave into exponential ramps.",
      "formulas": [
        "\\tau = R \\cdot C = 10\\text{k}\\Omega \\times 0.1\\mu\\text{F} = 1.0\\text{ ms}",
        "v_C(t) = V_{final} + (V_{initial} - V_{final})e^{-t/\\tau}"
      ],
      "expectedResults": "CH1 displays square wave pulses, and CH2 displays smooth charging and discharging exponential curves.",
      "suggestedExperiments": [
        "Increase R to 100kΩ (τ = 10ms) to see linear triangular integration.",
        "Decrease R to 1kΩ to see rapid settling spikes."
      ]
    },
    "data": {
      "components": {
        "ac_source": {
          "id": "ac_source",
          "kind": "ac_voltage",
          "label": "Square Wave (5V 10Hz)",
          "params": {
            "voltage": 5,
            "frequency": 10,
            "amplitude": 5,
            "waveform": "square",
            "offset": 2.5
          }
        },
        "r1": {
          "id": "r1",
          "kind": "resistor",
          "label": "Resistor (10kΩ)",
          "params": {
            "resistance": 10000
          }
        },
        "c1": {
          "id": "c1",
          "kind": "capacitor",
          "label": "Capacitor (0.1µF)",
          "params": {
            "capacitance": 1e-7,
            "rotation": 90
          }
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        },
        "scope_in": {
          "id": "scope_in",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Square In)",
          "params": {
            "scopeChannel": 1
          }
        },
        "scope_out": {
          "id": "scope_out",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Integrated Out)",
          "params": {
            "scopeChannel": 2
          }
        }
      },
      "nodes": [
        {
          "id": "ac_source",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_source",
            "kind": "ac_voltage",
            "label": "Square Wave (5V 10Hz)",
            "params": {
              "voltage": 5,
              "frequency": 10,
              "amplitude": 5,
              "waveform": "square",
              "offset": 2.5
            }
          }
        },
        {
          "id": "r1",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r1",
            "kind": "resistor",
            "label": "Resistor (10kΩ)",
            "params": {
              "resistance": 10000
            }
          }
        },
        {
          "id": "c1",
          "type": "customComponent",
          "position": {
            "x": 580,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "c1",
            "kind": "capacitor",
            "label": "Capacitor (0.1µF)",
            "params": {
              "capacitance": 1e-7,
              "rotation": 90
            }
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 420
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        },
        {
          "id": "scope_in",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_in",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Square In)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "scope_out",
          "type": "customComponent",
          "position": {
            "x": 580,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_out",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Integrated Out)",
            "params": {
              "scopeChannel": 2
            }
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "ac_source",
          "target": "r1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "r1",
          "target": "c1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "c1",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "ac_source",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "scope_in",
          "target": "ac_source",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "scope_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "scope_out",
          "target": "c1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "scope_out",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "diode_clipper": {
    "id": "diode_clipper",
    "name": "Diode Symmetrical Clipper (Limiter)",
    "category": "semiconductors",
    "description": "Dual back-to-back diode limiter circuit that clips AC voltage peaks exceeding forward voltage Vf (±0.7V).",
    "difficulty": "Beginner",
    "tags": [
      "Diodes",
      "Non-linear",
      "Waveform Shaper"
    ],
    "theory": {
      "overview": "Clipping circuits restrict voltage excursions beyond a predetermined threshold. Two opposing diodes in parallel limit signal peaks between -Vf and +Vf.",
      "formulas": [
        "V_{out, max} \\approx +V_f \\approx +0.7\\text{ V}",
        "V_{out, min} \\approx -V_f \\approx -0.7\\text{ V}"
      ],
      "expectedResults": "A 5V AC sine input is cleanly clipped into a flattened square-like wave bounded between +0.7V and -0.7V.",
      "suggestedExperiments": [
        "Connect a DC voltage source in series with each diode to create asymmetric clipping levels (e.g. +2.5V and -1.0V)."
      ]
    },
    "data": {
      "components": {
        "ac_source": {
          "id": "ac_source",
          "kind": "ac_voltage",
          "label": "AC Input (5V 10Hz)",
          "params": {
            "voltage": 5,
            "frequency": 10,
            "amplitude": 5,
            "waveform": "sine"
          }
        },
        "r_series": {
          "id": "r_series",
          "kind": "resistor",
          "label": "Series Resistor (1kΩ)",
          "params": {
            "resistance": 1000
          }
        },
        "d1": {
          "id": "d1",
          "kind": "diode",
          "label": "Diode D1 (Clip +)",
          "params": {
            "rotation": 90
          }
        },
        "d2": {
          "id": "d2",
          "kind": "diode",
          "label": "Diode D2 (Clip -)",
          "params": {
            "rotation": 270
          }
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        },
        "scope_in": {
          "id": "scope_in",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Vin)",
          "params": {
            "scopeChannel": 1
          }
        },
        "scope_out": {
          "id": "scope_out",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Vclipped)",
          "params": {
            "scopeChannel": 2
          }
        }
      },
      "nodes": [
        {
          "id": "ac_source",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_source",
            "kind": "ac_voltage",
            "label": "AC Input (5V 10Hz)",
            "params": {
              "voltage": 5,
              "frequency": 10,
              "amplitude": 5,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "r_series",
          "type": "customComponent",
          "position": {
            "x": 340,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_series",
            "kind": "resistor",
            "label": "Series Resistor (1kΩ)",
            "params": {
              "resistance": 1000
            }
          }
        },
        {
          "id": "d1",
          "type": "customComponent",
          "position": {
            "x": 540,
            "y": 140
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "d1",
            "kind": "diode",
            "label": "Diode D1 (Clip +)",
            "params": {
              "rotation": 90
            }
          }
        },
        {
          "id": "d2",
          "type": "customComponent",
          "position": {
            "x": 660,
            "y": 140
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "d2",
            "kind": "diode",
            "label": "Diode D2 (Clip -)",
            "params": {
              "rotation": 270
            }
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 600,
            "y": 360
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        },
        {
          "id": "scope_in",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_in",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Vin)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "scope_out",
          "type": "customComponent",
          "position": {
            "x": 660,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_out",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Vclipped)",
            "params": {
              "scopeChannel": 2
            }
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "ac_source",
          "target": "r_series",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "r_series",
          "target": "d1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "r_series",
          "target": "d2",
          "sourceHandle": "n",
          "targetHandle": "n",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "d1",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "d2",
          "target": "gnd",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "ac_source",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "scope_in",
          "target": "ac_source",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "scope_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "scope_out",
          "target": "r_series",
          "sourceHandle": "p",
          "targetHandle": "n",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "scope_out",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "diode_clamper": {
    "id": "diode_clamper",
    "name": "Diode Clamper (DC Restorer)",
    "category": "semiconductors",
    "description": "Capacitive clamping circuit that shifts an AC sine wave downwards so its positive peak sits at +0.7V.",
    "difficulty": "Intermediate",
    "tags": [
      "Diodes",
      "DC Restorer",
      "Waveform Shaper"
    ],
    "theory": {
      "overview": "A clamper adds a DC component to an AC signal without changing its waveform shape or peak-to-peak amplitude.",
      "formulas": [
        "V_{out, peak-to-peak} = V_{in, peak-to-peak} = 10\\text{ V}",
        "V_{out, max} \\approx +V_f \\approx +0.7\\text{ V}",
        "V_{out, min} \\approx -2V_p + V_f \\approx -9.3\\text{ V}"
      ],
      "expectedResults": "CH1 shows centered 10Vpp AC wave (±5V). CH2 shows the same 10Vpp wave shifted downward between +0.7V and -9.3V.",
      "suggestedExperiments": [
        "Reverse diode orientation to create a positive clamper shifting the entire wave above -0.7V."
      ]
    },
    "data": {
      "components": {
        "ac_source": {
          "id": "ac_source",
          "kind": "ac_voltage",
          "label": "AC Source (5Vpk 10Hz)",
          "params": {
            "voltage": 5,
            "frequency": 10,
            "amplitude": 5,
            "waveform": "sine"
          }
        },
        "c1": {
          "id": "c1",
          "kind": "capacitor",
          "label": "Clamp Cap (10µF)",
          "params": {
            "capacitance": 0.00001
          }
        },
        "d1": {
          "id": "d1",
          "kind": "diode",
          "label": "Clamping Diode",
          "params": {
            "rotation": 90
          }
        },
        "r_load": {
          "id": "r_load",
          "kind": "resistor",
          "label": "Bleeder Resistor (100kΩ)",
          "params": {
            "resistance": 100000,
            "rotation": 90
          }
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        },
        "scope_in": {
          "id": "scope_in",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Input AC)",
          "params": {
            "scopeChannel": 1
          }
        },
        "scope_out": {
          "id": "scope_out",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Clamped DC)",
          "params": {
            "scopeChannel": 2
          }
        }
      },
      "nodes": [
        {
          "id": "ac_source",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_source",
            "kind": "ac_voltage",
            "label": "AC Source (5Vpk 10Hz)",
            "params": {
              "voltage": 5,
              "frequency": 10,
              "amplitude": 5,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "c1",
          "type": "customComponent",
          "position": {
            "x": 340,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "c1",
            "kind": "capacitor",
            "label": "Clamp Cap (10µF)",
            "params": {
              "capacitance": 0.00001
            }
          }
        },
        {
          "id": "d1",
          "type": "customComponent",
          "position": {
            "x": 540,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "d1",
            "kind": "diode",
            "label": "Clamping Diode",
            "params": {
              "rotation": 90
            }
          }
        },
        {
          "id": "r_load",
          "type": "customComponent",
          "position": {
            "x": 700,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_load",
            "kind": "resistor",
            "label": "Bleeder Resistor (100kΩ)",
            "params": {
              "resistance": 100000,
              "rotation": 90
            }
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 540,
            "y": 420
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        },
        {
          "id": "scope_in",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_in",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Input AC)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "scope_out",
          "type": "customComponent",
          "position": {
            "x": 700,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_out",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Clamped DC)",
            "params": {
              "scopeChannel": 2
            }
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "ac_source",
          "target": "c1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "c1",
          "target": "d1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "c1",
          "target": "r_load",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "d1",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "r_load",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "ac_source",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "scope_in",
          "target": "ac_source",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "scope_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "scope_out",
          "target": "c1",
          "sourceHandle": "p",
          "targetHandle": "n",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "scope_out",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "zener_voltage_regulator": {
    "id": "zener_voltage_regulator",
    "name": "Zener Diode 5.1V Voltage Regulator",
    "category": "semiconductors",
    "description": "Shunt voltage regulator holding a stable 5.1V across load resistor RL despite changes in 12V DC input.",
    "difficulty": "Beginner",
    "tags": [
      "Zener",
      "Voltage Regulator",
      "DC Power"
    ],
    "theory": {
      "overview": "Operates in reverse breakdown region where voltage remains virtually constant at Vz over wide current ranges.",
      "formulas": [
        "V_L = V_z \\approx 5.1\\text{ V}",
        "I_s = \\frac{V_{in} - V_z}{R_s} = \\frac{12\\text{V} - 5.1\\text{V}}{470\\Omega} \\approx 14.68\\text{ mA}",
        "I_L = \\frac{V_z}{R_L} = \\frac{5.1\\text{V}}{1\\text{k}\\Omega} = 5.1\\text{ mA}",
        "I_z = I_s - I_L \\approx 9.58\\text{ mA}"
      ],
      "expectedResults": "Voltmeter across load displays steady 5.10V. Changing Vin from 8V to 15V keeps load voltage tightly clamped around 5.1V.",
      "suggestedExperiments": [
        "Change Vin between 8V and 18V; verify load voltage stays at 5.1V.",
        "Decrease RL to 100Ω; observe that Iz drops to 0 and regulation fails when required IL exceeds Is."
      ]
    },
    "data": {
      "components": {
        "dc_source": {
          "id": "dc_source",
          "kind": "dc_voltage",
          "label": "DC Supply (12V)",
          "params": {
            "voltage": 12,
            "rotation": 90
          }
        },
        "r_series": {
          "id": "r_series",
          "kind": "resistor",
          "label": "Series Rs (470Ω)",
          "params": {
            "resistance": 470
          }
        },
        "zener1": {
          "id": "zener1",
          "kind": "zener",
          "label": "Zener (5.1V)",
          "params": {
            "zenerVoltage": 5.1,
            "rotation": 270
          }
        },
        "r_load": {
          "id": "r_load",
          "kind": "resistor",
          "label": "Load RL (1kΩ)",
          "params": {
            "resistance": 1000,
            "rotation": 90
          }
        },
        "v_meter": {
          "id": "v_meter",
          "kind": "voltmeter",
          "label": "DC Voltmeter (Vout)",
          "params": {}
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "dc_source",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "dc_source",
            "kind": "dc_voltage",
            "label": "DC Supply (12V)",
            "params": {
              "voltage": 12,
              "rotation": 90
            }
          }
        },
        {
          "id": "r_series",
          "type": "customComponent",
          "position": {
            "x": 320,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_series",
            "kind": "resistor",
            "label": "Series Rs (470Ω)",
            "params": {
              "resistance": 470
            }
          }
        },
        {
          "id": "zener1",
          "type": "customComponent",
          "position": {
            "x": 520,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "zener1",
            "kind": "zener",
            "label": "Zener (5.1V)",
            "params": {
              "zenerVoltage": 5.1,
              "rotation": 270
            }
          }
        },
        {
          "id": "r_load",
          "type": "customComponent",
          "position": {
            "x": 680,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_load",
            "kind": "resistor",
            "label": "Load RL (1kΩ)",
            "params": {
              "resistance": 1000,
              "rotation": 90
            }
          }
        },
        {
          "id": "v_meter",
          "type": "customComponent",
          "position": {
            "x": 840,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "v_meter",
            "kind": "voltmeter",
            "label": "DC Voltmeter (Vout)",
            "params": {}
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 520,
            "y": 420
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "dc_source",
          "target": "r_series",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "r_series",
          "target": "zener1",
          "sourceHandle": "n",
          "targetHandle": "n",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "r_series",
          "target": "r_load",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "r_series",
          "target": "v_meter",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "zener1",
          "target": "gnd",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "r_load",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "v_meter",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "dc_source",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "full_wave_rectifier": {
    "id": "full_wave_rectifier",
    "name": "Full Wave Bridge Rectifier (Unfiltered)",
    "category": "power",
    "description": "4-diode Graetz bridge rectifier converting alternating AC voltage into pulsating DC with double the fundamental frequency (20 Hz).",
    "difficulty": "Beginner",
    "tags": [
      "Power",
      "Rectifier",
      "Diodes"
    ],
    "theory": {
      "overview": "Converts both positive and negative AC half-cycles into unidirectional pulsating DC current through load resistor RL.",
      "formulas": [
        "V_{peak, out} = V_{peak, in} - 2V_f \\approx 5\\text{V} - 1.4\\text{V} = 3.6\\text{ V}",
        "f_{ripple} = 2 \\times f_{in} = 2 \\times 10\\text{Hz} = 20\\text{ Hz}"
      ],
      "expectedResults": "Oscilloscope CH1 shows pure 10Hz AC sine wave. CH2 shows unipolar 20Hz pulsating DC arches peaking at ~3.6V.",
      "suggestedExperiments": [
        "Connect a 100µF capacitor in parallel with RL to observe smoothing ripple voltage."
      ]
    },
    "data": {
      "components": {
        "ac_voltage_1": {
          "id": "ac_voltage_1",
          "kind": "ac_voltage",
          "label": "AC Voltage Source",
          "params": {
            "voltage": 5,
            "frequency": 10,
            "amplitude": 5,
            "waveform": "sine"
          }
        },
        "diode_d1": {
          "id": "diode_d1",
          "kind": "diode",
          "label": "Diode D1",
          "params": {
            "rotation": 90
          }
        },
        "diode_d2": {
          "id": "diode_d2",
          "kind": "diode",
          "label": "Diode D2",
          "params": {
            "rotation": 270
          }
        },
        "diode_d3": {
          "id": "diode_d3",
          "kind": "diode",
          "label": "Diode D3",
          "params": {
            "rotation": 90
          }
        },
        "diode_d4": {
          "id": "diode_d4",
          "kind": "diode",
          "label": "Diode D4",
          "params": {
            "rotation": 270
          }
        },
        "resistor_load": {
          "id": "resistor_load",
          "kind": "resistor",
          "label": "Load Resistor",
          "params": {
            "resistance": 1000
          }
        },
        "ground_1": {
          "id": "ground_1",
          "kind": "ground",
          "label": "Ground",
          "params": {}
        },
        "oscilloscope_in": {
          "id": "oscilloscope_in",
          "kind": "oscilloscope",
          "label": "Scope (AC Input)",
          "params": {
            "scopeChannel": 1
          }
        },
        "oscilloscope_out": {
          "id": "oscilloscope_out",
          "kind": "oscilloscope",
          "label": "Scope (Rectified Output)",
          "params": {
            "scopeChannel": 2
          }
        }
      },
      "nodes": [
        {
          "id": "ac_voltage_1",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_voltage_1",
            "kind": "ac_voltage",
            "label": "AC Voltage Source",
            "params": {
              "voltage": 5,
              "frequency": 10,
              "amplitude": 5,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "diode_d1",
          "type": "customComponent",
          "position": {
            "x": 400,
            "y": 150
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "diode_d1",
            "kind": "diode",
            "label": "Diode D1",
            "params": {
              "rotation": 90
            }
          }
        },
        {
          "id": "diode_d2",
          "type": "customComponent",
          "position": {
            "x": 400,
            "y": 380
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "diode_d2",
            "kind": "diode",
            "label": "Diode D2",
            "params": {
              "rotation": 270
            }
          }
        },
        {
          "id": "diode_d3",
          "type": "customComponent",
          "position": {
            "x": 700,
            "y": 380
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "diode_d3",
            "kind": "diode",
            "label": "Diode D3",
            "params": {
              "rotation": 90
            }
          }
        },
        {
          "id": "diode_d4",
          "type": "customComponent",
          "position": {
            "x": 700,
            "y": 150
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "diode_d4",
            "kind": "diode",
            "label": "Diode D4",
            "params": {
              "rotation": 270
            }
          }
        },
        {
          "id": "resistor_load",
          "type": "customComponent",
          "position": {
            "x": 550,
            "y": 260
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "resistor_load",
            "kind": "resistor",
            "label": "Load Resistor",
            "params": {
              "resistance": 1000
            }
          }
        },
        {
          "id": "ground_1",
          "type": "customComponent",
          "position": {
            "x": 140,
            "y": 520
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ground_1",
            "kind": "ground",
            "label": "Ground",
            "params": {}
          }
        },
        {
          "id": "oscilloscope_in",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "oscilloscope_in",
            "kind": "oscilloscope",
            "label": "Scope (AC Input)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "oscilloscope_out",
          "type": "customComponent",
          "position": {
            "x": 550,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "oscilloscope_out",
            "kind": "oscilloscope",
            "label": "Scope (Rectified Output)",
            "params": {
              "scopeChannel": 2
            }
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "ac_voltage_1",
          "target": "diode_d1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "ac_voltage_1",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "oscilloscope_in",
          "target": "ac_voltage_1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "oscilloscope_in",
          "target": "ac_voltage_1",
          "sourceHandle": "n",
          "targetHandle": "n",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "diode_d1",
          "target": "resistor_load",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "resistor_load",
          "target": "diode_d3",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "diode_d2",
          "target": "resistor_load",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "resistor_load",
          "target": "diode_d4",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "diode_d4",
          "target": "ac_voltage_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "diode_d2",
          "target": "ground_1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "diode_d3",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e12",
          "source": "oscilloscope_out",
          "target": "resistor_load",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e13",
          "source": "oscilloscope_out",
          "target": "resistor_load",
          "sourceHandle": "n",
          "targetHandle": "n",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "full_wave_rectifier_cap": {
    "id": "full_wave_rectifier_cap",
    "name": "Full Wave Rectifier with Capacitor Filter",
    "category": "power",
    "description": "Full-wave 4-diode rectifier bridge with parallel 100µF reservoir smoothing capacitor demonstrating low ripple DC voltage output.",
    "difficulty": "Intermediate",
    "tags": [
      "Power",
      "Filter",
      "DC Power",
      "Ripple"
    ],
    "theory": {
      "overview": "The reservoir capacitor charges to the peak AC voltage minus diode drops during conduction peaks and slowly discharges through RL between cycles, drastically reducing ripple.",
      "formulas": [
        "V_{peak} \\approx V_{ac, peak} - 2V_f \\approx 5\\text{V} - 1.4\\text{V} = 3.6\\text{ V}",
        "V_{ripple} \\approx \\frac{I_{load}}{2 f C} = \\frac{V_{dc}}{2 f R_L C}"
      ],
      "expectedResults": "Scope shows smoothed DC voltage (~3.5V) with faint 20Hz ripple sawtooth of less than 350mVpp.",
      "suggestedExperiments": [
        "Decrease capacitor to 10µF to observe larger ripple amplitude.",
        "Decrease load resistance to 50Ω to observe increased ripple due to heavier current draw."
      ]
    },
    "data": {
      "components": {
        "ac_voltage_1": {
          "id": "ac_voltage_1",
          "kind": "ac_voltage",
          "label": "AC Voltage Source",
          "params": {
            "voltage": 5,
            "frequency": 10,
            "amplitude": 5,
            "waveform": "sine"
          }
        },
        "diode_d1": {
          "id": "diode_d1",
          "kind": "diode",
          "label": "Diode D1",
          "params": {
            "rotation": 90
          }
        },
        "diode_d2": {
          "id": "diode_d2",
          "kind": "diode",
          "label": "Diode D2",
          "params": {
            "rotation": 270
          }
        },
        "diode_d3": {
          "id": "diode_d3",
          "kind": "diode",
          "label": "Diode D3",
          "params": {
            "rotation": 90
          }
        },
        "diode_d4": {
          "id": "diode_d4",
          "kind": "diode",
          "label": "Diode D4",
          "params": {
            "rotation": 270
          }
        },
        "capacitor_filter": {
          "id": "capacitor_filter",
          "kind": "capacitor",
          "label": "Filter Capacitor",
          "params": {
            "capacitance": 0.0001,
            "rotation": 90
          }
        },
        "resistor_load": {
          "id": "resistor_load",
          "kind": "resistor",
          "label": "Load Resistor",
          "params": {
            "resistance": 1000
          }
        },
        "ground_1": {
          "id": "ground_1",
          "kind": "ground",
          "label": "Ground",
          "params": {}
        },
        "oscilloscope_in": {
          "id": "oscilloscope_in",
          "kind": "oscilloscope",
          "label": "Scope (AC Input)",
          "params": {
            "scopeChannel": 1
          }
        },
        "oscilloscope_out": {
          "id": "oscilloscope_out",
          "kind": "oscilloscope",
          "label": "Scope (Filtered DC)",
          "params": {
            "scopeChannel": 2
          }
        }
      },
      "nodes": [
        {
          "id": "ac_voltage_1",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_voltage_1",
            "kind": "ac_voltage",
            "label": "AC Voltage Source",
            "params": {
              "voltage": 5,
              "frequency": 10,
              "amplitude": 5,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "diode_d1",
          "type": "customComponent",
          "position": {
            "x": 400,
            "y": 150
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "diode_d1",
            "kind": "diode",
            "label": "Diode D1",
            "params": {
              "rotation": 90
            }
          }
        },
        {
          "id": "diode_d2",
          "type": "customComponent",
          "position": {
            "x": 400,
            "y": 380
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "diode_d2",
            "kind": "diode",
            "label": "Diode D2",
            "params": {
              "rotation": 270
            }
          }
        },
        {
          "id": "diode_d3",
          "type": "customComponent",
          "position": {
            "x": 700,
            "y": 380
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "diode_d3",
            "kind": "diode",
            "label": "Diode D3",
            "params": {
              "rotation": 90
            }
          }
        },
        {
          "id": "diode_d4",
          "type": "customComponent",
          "position": {
            "x": 700,
            "y": 150
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "diode_d4",
            "kind": "diode",
            "label": "Diode D4",
            "params": {
              "rotation": 270
            }
          }
        },
        {
          "id": "capacitor_filter",
          "type": "customComponent",
          "position": {
            "x": 530,
            "y": 260
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "capacitor_filter",
            "kind": "capacitor",
            "label": "Filter Capacitor",
            "params": {
              "capacitance": 0.0001,
              "rotation": 90
            }
          }
        },
        {
          "id": "resistor_load",
          "type": "customComponent",
          "position": {
            "x": 680,
            "y": 260
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "resistor_load",
            "kind": "resistor",
            "label": "Load Resistor",
            "params": {
              "resistance": 1000
            }
          }
        },
        {
          "id": "ground_1",
          "type": "customComponent",
          "position": {
            "x": 140,
            "y": 520
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ground_1",
            "kind": "ground",
            "label": "Ground",
            "params": {}
          }
        },
        {
          "id": "oscilloscope_in",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "oscilloscope_in",
            "kind": "oscilloscope",
            "label": "Scope (AC Input)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "oscilloscope_out",
          "type": "customComponent",
          "position": {
            "x": 680,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "oscilloscope_out",
            "kind": "oscilloscope",
            "label": "Scope (Filtered DC)",
            "params": {
              "scopeChannel": 2
            }
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "ac_voltage_1",
          "target": "diode_d1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "ac_voltage_1",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "oscilloscope_in",
          "target": "ac_voltage_1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "oscilloscope_in",
          "target": "ac_voltage_1",
          "sourceHandle": "n",
          "targetHandle": "n",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "diode_d1",
          "target": "capacitor_filter",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "capacitor_filter",
          "target": "resistor_load",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "resistor_load",
          "target": "diode_d3",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "diode_d2",
          "target": "capacitor_filter",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "capacitor_filter",
          "target": "diode_d4",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "diode_d4",
          "target": "ac_voltage_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "diode_d2",
          "target": "ground_1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e12",
          "source": "diode_d3",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e13",
          "source": "oscilloscope_out",
          "target": "resistor_load",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e14",
          "source": "oscilloscope_out",
          "target": "resistor_load",
          "sourceHandle": "n",
          "targetHandle": "n",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e15",
          "source": "capacitor_filter",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "bjt_dc_bias": {
    "id": "bjt_dc_bias",
    "name": "BJT Transistor DC Bias & Q-Point",
    "category": "semiconductors",
    "description": "Fixed base bias characterization circuit for NPN bipolar junction transistor with direct Base/Collector current and voltage meters.",
    "difficulty": "Beginner",
    "tags": [
      "BJT",
      "Transistors",
      "DC Analysis",
      "Q-Point"
    ],
    "theory": {
      "overview": "Demonstrates forward active region operation where base current Ib controls collector current Ic according to Ic = β · Ib.",
      "formulas": [
        "I_B = \\frac{V_{CC} - V_{BE}}{R_B} \\approx \\frac{5\\text{V} - 0.7\\text{V}}{10\\text{k}\\Omega} \\approx 0.43\\text{ mA}",
        "I_C = \\beta \\cdot I_B \\quad \\text{(In active region)}",
        "V_{CE} = V_{CC} - I_C R_C"
      ],
      "expectedResults": "Base ammeter reads ~0.43 mA, Collector ammeter reads saturated/linear current, and voltmeter indicates Vce and Vbe (~0.7V).",
      "suggestedExperiments": [
        "Increase RB to 100kΩ to pull the transistor out of saturation into the linear active amplification region."
      ]
    },
    "data": {
      "components": {
        "dc_voltage_1": {
          "id": "dc_voltage_1",
          "kind": "dc_voltage",
          "label": "VCC Supply (5V)",
          "params": {
            "voltage": 5,
            "rotation": 90
          }
        },
        "resistor_rb": {
          "id": "resistor_rb",
          "kind": "resistor",
          "label": "Base Resistor (RB)",
          "params": {
            "resistance": 10000
          }
        },
        "ammeter_ib": {
          "id": "ammeter_ib",
          "kind": "ammeter",
          "label": "Base Ammeter (Ib)",
          "params": {}
        },
        "resistor_rc": {
          "id": "resistor_rc",
          "kind": "resistor",
          "label": "Collector Resistor (RC)",
          "params": {
            "resistance": 10000,
            "rotation": 90
          }
        },
        "ammeter_ic": {
          "id": "ammeter_ic",
          "kind": "ammeter",
          "label": "Collector Ammeter (Ic)",
          "params": {
            "rotation": 90
          }
        },
        "bjt_npn_1": {
          "id": "bjt_npn_1",
          "kind": "bjt_npn",
          "label": "BJT Transistor (NPN)",
          "params": {
            "beta": 100
          }
        },
        "voltmeter_vbe": {
          "id": "voltmeter_vbe",
          "kind": "voltmeter",
          "label": "VBE Voltmeter",
          "params": {}
        },
        "ground_1": {
          "id": "ground_1",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "dc_voltage_1",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "dc_voltage_1",
            "kind": "dc_voltage",
            "label": "VCC Supply (5V)",
            "params": {
              "voltage": 5,
              "rotation": 90
            }
          }
        },
        {
          "id": "resistor_rb",
          "type": "customComponent",
          "position": {
            "x": 280,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "resistor_rb",
            "kind": "resistor",
            "label": "Base Resistor (RB)",
            "params": {
              "resistance": 10000
            }
          }
        },
        {
          "id": "ammeter_ib",
          "type": "customComponent",
          "position": {
            "x": 460,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ammeter_ib",
            "kind": "ammeter",
            "label": "Base Ammeter (Ib)",
            "params": {}
          }
        },
        {
          "id": "resistor_rc",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 60
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "resistor_rc",
            "kind": "resistor",
            "label": "Collector Resistor (RC)",
            "params": {
              "resistance": 10000,
              "rotation": 90
            }
          }
        },
        {
          "id": "ammeter_ic",
          "type": "customComponent",
          "position": {
            "x": 800,
            "y": 60
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ammeter_ic",
            "kind": "ammeter",
            "label": "Collector Ammeter (Ic)",
            "params": {
              "rotation": 90
            }
          }
        },
        {
          "id": "bjt_npn_1",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 240
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "bjt_npn_1",
            "kind": "bjt_npn",
            "label": "BJT Transistor (NPN)",
            "params": {
              "beta": 100
            }
          }
        },
        {
          "id": "voltmeter_vbe",
          "type": "customComponent",
          "position": {
            "x": 460,
            "y": 380
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "voltmeter_vbe",
            "kind": "voltmeter",
            "label": "VBE Voltmeter",
            "params": {}
          }
        },
        {
          "id": "ground_1",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 480
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ground_1",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "dc_voltage_1",
          "target": "resistor_rb",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "resistor_rb",
          "target": "ammeter_ib",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "ammeter_ib",
          "target": "bjt_npn_1",
          "sourceHandle": "n",
          "targetHandle": "base",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "dc_voltage_1",
          "target": "resistor_rc",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "resistor_rc",
          "target": "ammeter_ic",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "ammeter_ic",
          "target": "bjt_npn_1",
          "sourceHandle": "n",
          "targetHandle": "collector",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "bjt_npn_1",
          "target": "ground_1",
          "sourceHandle": "emitter",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "dc_voltage_1",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "voltmeter_vbe",
          "target": "bjt_npn_1",
          "sourceHandle": "p",
          "targetHandle": "base",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "voltmeter_vbe",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "bjt_voltage_divider_bias": {
    "id": "bjt_voltage_divider_bias",
    "name": "BJT Voltage Divider Bias (Stabilized)",
    "category": "semiconductors",
    "description": "Self-stabilizing 4-resistor voltage divider bias network with emitter degeneration resistor RE ensuring beta-independent Q-point.",
    "difficulty": "Intermediate",
    "tags": [
      "BJT",
      "Biasing",
      "Negative Feedback",
      "Amplifiers"
    ],
    "theory": {
      "overview": "Voltage divider biasing sets base voltage Vb via R1/R2. The emitter resistor RE provides negative current feedback that stabilizes collector current Ic against beta and temperature variations.",
      "formulas": [
        "V_B \\approx V_{CC} \\frac{R_2}{R_1 + R_2} = 12\\text{V} \\frac{10\\text{k}\\Omega}{33\\text{k}\\Omega + 10\\text{k}\\Omega} \\approx 2.79\\text{ V}",
        "V_E = V_B - V_{BE} \\approx 2.79\\text{V} - 0.7\\text{V} = 2.09\\text{ V}",
        "I_C \\approx I_E = \\frac{V_E}{R_E} = \\frac{2.09\\text{V}}{1\\text{k}\\Omega} \\approx 2.09\\text{ mA}",
        "V_C = V_{CC} - I_C R_C = 12\\text{V} - (2.09\\text{mA})(2.2\\text{k}\\Omega) \\approx 7.4\\text{ V}"
      ],
      "expectedResults": "Stable Q-point: Vce = Vc - Ve ≈ 5.3V, Ic ≈ 2.1 mA. Transistor sits squarely in the center of the active linear region.",
      "suggestedExperiments": [
        "Change transistor beta from 100 to 300 in Inspector; notice that collector voltage and current change by less than 5%!"
      ]
    },
    "data": {
      "components": {
        "vcc": {
          "id": "vcc",
          "kind": "dc_voltage",
          "label": "VCC (12V)",
          "params": {
            "voltage": 12,
            "rotation": 90
          }
        },
        "r1": {
          "id": "r1",
          "kind": "resistor",
          "label": "R1 (33kΩ)",
          "params": {
            "resistance": 33000,
            "rotation": 90
          }
        },
        "r2": {
          "id": "r2",
          "kind": "resistor",
          "label": "R2 (10kΩ)",
          "params": {
            "resistance": 10000,
            "rotation": 90
          }
        },
        "rc": {
          "id": "rc",
          "kind": "resistor",
          "label": "RC (2.2kΩ)",
          "params": {
            "resistance": 2200,
            "rotation": 90
          }
        },
        "re": {
          "id": "re",
          "kind": "resistor",
          "label": "RE (1kΩ)",
          "params": {
            "resistance": 1000,
            "rotation": 90
          }
        },
        "q1": {
          "id": "q1",
          "kind": "bjt_npn",
          "label": "NPN Transistor",
          "params": {
            "beta": 100
          }
        },
        "v_meter_vc": {
          "id": "v_meter_vc",
          "kind": "voltmeter",
          "label": "Collector Voltmeter",
          "params": {}
        },
        "v_meter_ve": {
          "id": "v_meter_ve",
          "kind": "voltmeter",
          "label": "Emitter Voltmeter",
          "params": {}
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "vcc",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "vcc",
            "kind": "dc_voltage",
            "label": "VCC (12V)",
            "params": {
              "voltage": 12,
              "rotation": 90
            }
          }
        },
        {
          "id": "r1",
          "type": "customComponent",
          "position": {
            "x": 260,
            "y": 80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r1",
            "kind": "resistor",
            "label": "R1 (33kΩ)",
            "params": {
              "resistance": 33000,
              "rotation": 90
            }
          }
        },
        {
          "id": "r2",
          "type": "customComponent",
          "position": {
            "x": 260,
            "y": 320
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r2",
            "kind": "resistor",
            "label": "R2 (10kΩ)",
            "params": {
              "resistance": 10000,
              "rotation": 90
            }
          }
        },
        {
          "id": "rc",
          "type": "customComponent",
          "position": {
            "x": 480,
            "y": 80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "rc",
            "kind": "resistor",
            "label": "RC (2.2kΩ)",
            "params": {
              "resistance": 2200,
              "rotation": 90
            }
          }
        },
        {
          "id": "re",
          "type": "customComponent",
          "position": {
            "x": 480,
            "y": 340
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "re",
            "kind": "resistor",
            "label": "RE (1kΩ)",
            "params": {
              "resistance": 1000,
              "rotation": 90
            }
          }
        },
        {
          "id": "q1",
          "type": "customComponent",
          "position": {
            "x": 480,
            "y": 210
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "q1",
            "kind": "bjt_npn",
            "label": "NPN Transistor",
            "params": {
              "beta": 100
            }
          }
        },
        {
          "id": "v_meter_vc",
          "type": "customComponent",
          "position": {
            "x": 700,
            "y": 140
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "v_meter_vc",
            "kind": "voltmeter",
            "label": "Collector Voltmeter",
            "params": {}
          }
        },
        {
          "id": "v_meter_ve",
          "type": "customComponent",
          "position": {
            "x": 700,
            "y": 320
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "v_meter_ve",
            "kind": "voltmeter",
            "label": "Emitter Voltmeter",
            "params": {}
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 480
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "vcc",
          "target": "r1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "vcc",
          "target": "rc",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "r1",
          "target": "r2",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "r1",
          "target": "q1",
          "sourceHandle": "n",
          "targetHandle": "base",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "rc",
          "target": "q1",
          "sourceHandle": "n",
          "targetHandle": "collector",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "q1",
          "target": "re",
          "sourceHandle": "emitter",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "rc",
          "target": "v_meter_vc",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "re",
          "target": "v_meter_ve",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "r2",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "re",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "v_meter_vc",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e12",
          "source": "v_meter_ve",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e13",
          "source": "vcc",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "bjt_small_signal_amp": {
    "id": "bjt_small_signal_amp",
    "name": "BJT Common-Emitter AC Amplifier",
    "category": "semiconductors",
    "description": "Common-Emitter AC small-signal amplifier with input/output coupling capacitors and dual-trace oscilloscope telemetry.",
    "difficulty": "Intermediate",
    "tags": [
      "BJT",
      "Amplifier",
      "AC Analysis",
      "Small Signal"
    ],
    "theory": {
      "overview": "A classic voltage amplifier providing high voltage gain with 180° phase inversion. Cin and Cout block DC bias while passing AC signals.",
      "formulas": [
        "A_v = -\\frac{R_C \\parallel R_L}{r_e} \\quad \\text{where } r_e \\approx \\frac{26\\text{ mV}}{I_E}",
        "\\phi = 180^\\circ \\quad \\text{(Inverted Output)}"
      ],
      "expectedResults": "CH1 shows 50mVpk input sine wave. CH2 shows amplified ~500mVpk inverted sine wave across RL (Gain Av ≈ -10).",
      "suggestedExperiments": [
        "Increase AC amplitude to 500mV to observe saturation clipping on the negative output peaks."
      ]
    },
    "data": {
      "components": {
        "dc_voltage_1": {
          "id": "dc_voltage_1",
          "kind": "dc_voltage",
          "label": "VCC (5V)",
          "params": {
            "voltage": 5,
            "rotation": 90
          }
        },
        "resistor_rb": {
          "id": "resistor_rb",
          "kind": "resistor",
          "label": "Base Resistor (RB)",
          "params": {
            "resistance": 180000
          }
        },
        "resistor_rc": {
          "id": "resistor_rc",
          "kind": "resistor",
          "label": "Collector Resistor (RC)",
          "params": {
            "resistance": 1000
          }
        },
        "bjt_npn_1": {
          "id": "bjt_npn_1",
          "kind": "bjt_npn",
          "label": "NPN Transistor",
          "params": {
            "beta": 100
          }
        },
        "ac_voltage_1": {
          "id": "ac_voltage_1",
          "kind": "ac_voltage",
          "label": "AC Input (50mV)",
          "params": {
            "voltage": 0.05,
            "frequency": 10,
            "amplitude": 0.05,
            "waveform": "sine"
          }
        },
        "capacitor_cin": {
          "id": "capacitor_cin",
          "kind": "capacitor",
          "label": "Capacitor Cin",
          "params": {
            "capacitance": 0.00001
          }
        },
        "capacitor_cout": {
          "id": "capacitor_cout",
          "kind": "capacitor",
          "label": "Capacitor Cout",
          "params": {
            "capacitance": 0.00001
          }
        },
        "resistor_rl": {
          "id": "resistor_rl",
          "kind": "resistor",
          "label": "Load Resistor (RL)",
          "params": {
            "resistance": 10000,
            "rotation": 90
          }
        },
        "oscilloscope_ch1": {
          "id": "oscilloscope_ch1",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Vin)",
          "params": {
            "scopeChannel": 1
          }
        },
        "oscilloscope_ch2": {
          "id": "oscilloscope_ch2",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Vout)",
          "params": {
            "scopeChannel": 2
          }
        },
        "ground_1": {
          "id": "ground_1",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "dc_voltage_1",
          "type": "customComponent",
          "position": {
            "x": 60,
            "y": 100
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "dc_voltage_1",
            "kind": "dc_voltage",
            "label": "VCC (5V)",
            "params": {
              "voltage": 5,
              "rotation": 90
            }
          }
        },
        {
          "id": "ac_voltage_1",
          "type": "customComponent",
          "position": {
            "x": 60,
            "y": 280
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_voltage_1",
            "kind": "ac_voltage",
            "label": "AC Input (50mV)",
            "params": {
              "voltage": 0.05,
              "frequency": 10,
              "amplitude": 0.05,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "capacitor_cin",
          "type": "customComponent",
          "position": {
            "x": 220,
            "y": 280
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "capacitor_cin",
            "kind": "capacitor",
            "label": "Capacitor Cin",
            "params": {
              "capacitance": 0.00001
            }
          }
        },
        {
          "id": "resistor_rb",
          "type": "customComponent",
          "position": {
            "x": 220,
            "y": 100
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "resistor_rb",
            "kind": "resistor",
            "label": "Base Resistor (RB)",
            "params": {
              "resistance": 180000
            }
          }
        },
        {
          "id": "resistor_rc",
          "type": "customComponent",
          "position": {
            "x": 420,
            "y": 100
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "resistor_rc",
            "kind": "resistor",
            "label": "Collector Resistor (RC)",
            "params": {
              "resistance": 1000
            }
          }
        },
        {
          "id": "bjt_npn_1",
          "type": "customComponent",
          "position": {
            "x": 420,
            "y": 240
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "bjt_npn_1",
            "kind": "bjt_npn",
            "label": "NPN Transistor",
            "params": {
              "beta": 100
            }
          }
        },
        {
          "id": "capacitor_cout",
          "type": "customComponent",
          "position": {
            "x": 600,
            "y": 190
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "capacitor_cout",
            "kind": "capacitor",
            "label": "Capacitor Cout",
            "params": {
              "capacitance": 0.00001
            }
          }
        },
        {
          "id": "resistor_rl",
          "type": "customComponent",
          "position": {
            "x": 760,
            "y": 190
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "resistor_rl",
            "kind": "resistor",
            "label": "Load Resistor (RL)",
            "params": {
              "resistance": 10000,
              "rotation": 90
            }
          }
        },
        {
          "id": "oscilloscope_ch1",
          "type": "customComponent",
          "position": {
            "x": 60,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "oscilloscope_ch1",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Vin)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "oscilloscope_ch2",
          "type": "customComponent",
          "position": {
            "x": 760,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "oscilloscope_ch2",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Vout)",
            "params": {
              "scopeChannel": 2
            }
          }
        },
        {
          "id": "ground_1",
          "type": "customComponent",
          "position": {
            "x": 420,
            "y": 440
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ground_1",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "dc_voltage_1",
          "target": "resistor_rb",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "dc_voltage_1",
          "target": "resistor_rc",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "ac_voltage_1",
          "target": "capacitor_cin",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "capacitor_cin",
          "target": "bjt_npn_1",
          "sourceHandle": "n",
          "targetHandle": "base",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "resistor_rb",
          "target": "bjt_npn_1",
          "sourceHandle": "n",
          "targetHandle": "base",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "resistor_rc",
          "target": "bjt_npn_1",
          "sourceHandle": "n",
          "targetHandle": "collector",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "resistor_rc",
          "target": "capacitor_cout",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "capacitor_cout",
          "target": "resistor_rl",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "bjt_npn_1",
          "target": "ground_1",
          "sourceHandle": "emitter",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "ac_voltage_1",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "dc_voltage_1",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e12",
          "source": "resistor_rl",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e13",
          "source": "oscilloscope_ch1",
          "target": "ac_voltage_1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e14",
          "source": "oscilloscope_ch1",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e15",
          "source": "oscilloscope_ch2",
          "target": "resistor_rl",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e16",
          "source": "oscilloscope_ch2",
          "target": "ground_1",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "bjt_emitter_follower": {
    "id": "bjt_emitter_follower",
    "name": "BJT Emitter Follower (Voltage Buffer)",
    "category": "semiconductors",
    "description": "Common-collector buffer offering high input impedance, low output impedance, unity voltage gain (Av ≈ 1), and zero phase shift.",
    "difficulty": "Intermediate",
    "tags": [
      "BJT",
      "Buffer",
      "Common Collector",
      "Impedance"
    ],
    "theory": {
      "overview": "The output is taken from the emitter terminal. Since Vout = Vin - Vbe, the output tracks the input with unity gain and no phase inversion.",
      "formulas": [
        "A_v = \\frac{R_E}{R_E + r_e} \\approx 1.0",
        "Z_{in} \\approx \\beta \\cdot R_E \\quad (\\text{High input impedance})",
        "Z_{out} \\approx r_e + \\frac{R_{source}}{\\beta} \\quad (\\text{Low output impedance})"
      ],
      "expectedResults": "CH1 (Input) and CH2 (Output) overlay almost perfectly with ~0.98x gain and in-phase alignment.",
      "suggestedExperiments": [
        "Connect a heavy 100Ω load resistor to the emitter; notice how the output voltage remains solid without sagging."
      ]
    },
    "data": {
      "components": {
        "vcc": {
          "id": "vcc",
          "kind": "dc_voltage",
          "label": "VCC (12V)",
          "params": {
            "voltage": 12,
            "rotation": 90
          }
        },
        "r_base": {
          "id": "r_base",
          "kind": "resistor",
          "label": "RB (100kΩ)",
          "params": {
            "resistance": 100000
          }
        },
        "q1": {
          "id": "q1",
          "kind": "bjt_npn",
          "label": "NPN Transistor",
          "params": {
            "beta": 100
          }
        },
        "r_emitter": {
          "id": "r_emitter",
          "kind": "resistor",
          "label": "RE (1kΩ)",
          "params": {
            "resistance": 1000,
            "rotation": 90
          }
        },
        "ac_in": {
          "id": "ac_in",
          "kind": "ac_voltage",
          "label": "AC Input (2V 10Hz)",
          "params": {
            "voltage": 2,
            "frequency": 10,
            "amplitude": 2,
            "waveform": "sine"
          }
        },
        "c_in": {
          "id": "c_in",
          "kind": "capacitor",
          "label": "Cin (10µF)",
          "params": {
            "capacitance": 0.00001
          }
        },
        "c_out": {
          "id": "c_out",
          "kind": "capacitor",
          "label": "Cout (10µF)",
          "params": {
            "capacitance": 0.00001
          }
        },
        "r_load": {
          "id": "r_load",
          "kind": "resistor",
          "label": "Load (1kΩ)",
          "params": {
            "resistance": 1000,
            "rotation": 90
          }
        },
        "scope_in": {
          "id": "scope_in",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Vin)",
          "params": {
            "scopeChannel": 1
          }
        },
        "scope_out": {
          "id": "scope_out",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Vout)",
          "params": {
            "scopeChannel": 2
          }
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "vcc",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "vcc",
            "kind": "dc_voltage",
            "label": "VCC (12V)",
            "params": {
              "voltage": 12,
              "rotation": 90
            }
          }
        },
        {
          "id": "ac_in",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 260
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_in",
            "kind": "ac_voltage",
            "label": "AC Input (2V 10Hz)",
            "params": {
              "voltage": 2,
              "frequency": 10,
              "amplitude": 2,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "c_in",
          "type": "customComponent",
          "position": {
            "x": 240,
            "y": 260
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "c_in",
            "kind": "capacitor",
            "label": "Cin (10µF)",
            "params": {
              "capacitance": 0.00001
            }
          }
        },
        {
          "id": "r_base",
          "type": "customComponent",
          "position": {
            "x": 240,
            "y": 80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_base",
            "kind": "resistor",
            "label": "RB (100kΩ)",
            "params": {
              "resistance": 100000
            }
          }
        },
        {
          "id": "q1",
          "type": "customComponent",
          "position": {
            "x": 440,
            "y": 180
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "q1",
            "kind": "bjt_npn",
            "label": "NPN Transistor",
            "params": {
              "beta": 100
            }
          }
        },
        {
          "id": "r_emitter",
          "type": "customComponent",
          "position": {
            "x": 440,
            "y": 340
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_emitter",
            "kind": "resistor",
            "label": "RE (1kΩ)",
            "params": {
              "resistance": 1000,
              "rotation": 90
            }
          }
        },
        {
          "id": "c_out",
          "type": "customComponent",
          "position": {
            "x": 620,
            "y": 260
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "c_out",
            "kind": "capacitor",
            "label": "Cout (10µF)",
            "params": {
              "capacitance": 0.00001
            }
          }
        },
        {
          "id": "r_load",
          "type": "customComponent",
          "position": {
            "x": 780,
            "y": 260
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_load",
            "kind": "resistor",
            "label": "Load (1kΩ)",
            "params": {
              "resistance": 1000,
              "rotation": 90
            }
          }
        },
        {
          "id": "scope_in",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_in",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Vin)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "scope_out",
          "type": "customComponent",
          "position": {
            "x": 780,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_out",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Vout)",
            "params": {
              "scopeChannel": 2
            }
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 440,
            "y": 480
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "vcc",
          "target": "r_base",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "vcc",
          "target": "q1",
          "sourceHandle": "p",
          "targetHandle": "collector",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "ac_in",
          "target": "c_in",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "c_in",
          "target": "q1",
          "sourceHandle": "n",
          "targetHandle": "base",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "r_base",
          "target": "q1",
          "sourceHandle": "n",
          "targetHandle": "base",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "q1",
          "target": "r_emitter",
          "sourceHandle": "emitter",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "q1",
          "target": "c_out",
          "sourceHandle": "emitter",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "c_out",
          "target": "r_load",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "r_emitter",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "r_load",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "vcc",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e12",
          "source": "ac_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e13",
          "source": "scope_in",
          "target": "ac_in",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e14",
          "source": "scope_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e15",
          "source": "scope_out",
          "target": "r_load",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e16",
          "source": "scope_out",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "mosfet_common_source": {
    "id": "mosfet_common_source",
    "name": "NMOS Common-Source Amplifier",
    "category": "semiconductors",
    "description": "N-channel enhancement MOSFET small-signal amplifier demonstrating voltage amplification and square-law transconductance.",
    "difficulty": "Intermediate",
    "tags": [
      "MOSFET",
      "Amplifier",
      "Common Source",
      "Transconductance"
    ],
    "theory": {
      "overview": "The input voltage modifies gate-to-source potential Vgs, modulating drain current Id according to square-law saturation equations, causing amplified voltage variations across RD.",
      "formulas": [
        "I_D = \\frac{K_n}{2}(V_{GS} - V_{th})^2",
        "g_m = K_n (V_{GS} - V_{th})",
        "A_v = -g_m \\cdot R_D"
      ],
      "expectedResults": "Small 0.2Vpk input sine wave produces an inverted, amplified ~1.2Vpk output across RD (Gain Av ≈ -6).",
      "suggestedExperiments": [
        "Vary gate bias voltage to adjust the operating transconductance gm."
      ]
    },
    "data": {
      "components": {
        "vdd": {
          "id": "vdd",
          "kind": "dc_voltage",
          "label": "VDD (12V)",
          "params": {
            "voltage": 12,
            "rotation": 90
          }
        },
        "v_gate_bias": {
          "id": "v_gate_bias",
          "kind": "dc_voltage",
          "label": "Gate Bias (3.5V)",
          "params": {
            "voltage": 3.5,
            "rotation": 90
          }
        },
        "r_drain": {
          "id": "r_drain",
          "kind": "resistor",
          "label": "RD (2kΩ)",
          "params": {
            "resistance": 2000,
            "rotation": 90
          }
        },
        "mos1": {
          "id": "mos1",
          "kind": "mosfet_n_enh",
          "label": "N-MOSFET (Vth=2V)",
          "params": {
            "vth": 2,
            "kn": 0.002
          }
        },
        "ac_in": {
          "id": "ac_in",
          "kind": "ac_voltage",
          "label": "AC Input (0.2V)",
          "params": {
            "voltage": 0.2,
            "frequency": 10,
            "amplitude": 0.2,
            "waveform": "sine"
          }
        },
        "c_in": {
          "id": "c_in",
          "kind": "capacitor",
          "label": "Cin (1µF)",
          "params": {
            "capacitance": 0.000001
          }
        },
        "c_out": {
          "id": "c_out",
          "kind": "capacitor",
          "label": "Cout (1µF)",
          "params": {
            "capacitance": 0.000001
          }
        },
        "r_load": {
          "id": "r_load",
          "kind": "resistor",
          "label": "RL (10kΩ)",
          "params": {
            "resistance": 10000,
            "rotation": 90
          }
        },
        "scope_in": {
          "id": "scope_in",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Vin)",
          "params": {
            "scopeChannel": 1
          }
        },
        "scope_out": {
          "id": "scope_out",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Vout)",
          "params": {
            "scopeChannel": 2
          }
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "vdd",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "vdd",
            "kind": "dc_voltage",
            "label": "VDD (12V)",
            "params": {
              "voltage": 12,
              "rotation": 90
            }
          }
        },
        {
          "id": "v_gate_bias",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 240
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "v_gate_bias",
            "kind": "dc_voltage",
            "label": "Gate Bias (3.5V)",
            "params": {
              "voltage": 3.5,
              "rotation": 90
            }
          }
        },
        {
          "id": "ac_in",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 380
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_in",
            "kind": "ac_voltage",
            "label": "AC Input (0.2V)",
            "params": {
              "voltage": 0.2,
              "frequency": 10,
              "amplitude": 0.2,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "c_in",
          "type": "customComponent",
          "position": {
            "x": 260,
            "y": 380
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "c_in",
            "kind": "capacitor",
            "label": "Cin (1µF)",
            "params": {
              "capacitance": 0.000001
            }
          }
        },
        {
          "id": "r_drain",
          "type": "customComponent",
          "position": {
            "x": 440,
            "y": 80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_drain",
            "kind": "resistor",
            "label": "RD (2kΩ)",
            "params": {
              "resistance": 2000,
              "rotation": 90
            }
          }
        },
        {
          "id": "mos1",
          "type": "customComponent",
          "position": {
            "x": 440,
            "y": 240
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "mos1",
            "kind": "mosfet_n_enh",
            "label": "N-MOSFET (Vth=2V)",
            "params": {
              "vth": 2,
              "kn": 0.002
            }
          }
        },
        {
          "id": "c_out",
          "type": "customComponent",
          "position": {
            "x": 620,
            "y": 180
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "c_out",
            "kind": "capacitor",
            "label": "Cout (1µF)",
            "params": {
              "capacitance": 0.000001
            }
          }
        },
        {
          "id": "r_load",
          "type": "customComponent",
          "position": {
            "x": 780,
            "y": 180
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_load",
            "kind": "resistor",
            "label": "RL (10kΩ)",
            "params": {
              "resistance": 10000,
              "rotation": 90
            }
          }
        },
        {
          "id": "scope_in",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_in",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Vin)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "scope_out",
          "type": "customComponent",
          "position": {
            "x": 780,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_out",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Vout)",
            "params": {
              "scopeChannel": 2
            }
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 440,
            "y": 480
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "vdd",
          "target": "r_drain",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "r_drain",
          "target": "mos1",
          "sourceHandle": "n",
          "targetHandle": "drain",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "r_drain",
          "target": "c_out",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "v_gate_bias",
          "target": "mos1",
          "sourceHandle": "p",
          "targetHandle": "gate",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "ac_in",
          "target": "c_in",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "c_in",
          "target": "mos1",
          "sourceHandle": "n",
          "targetHandle": "gate",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "c_out",
          "target": "r_load",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "mos1",
          "target": "gnd",
          "sourceHandle": "source",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "vdd",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "v_gate_bias",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "ac_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e12",
          "source": "r_load",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e13",
          "source": "scope_in",
          "target": "ac_in",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e14",
          "source": "scope_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e15",
          "source": "scope_out",
          "target": "r_load",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e16",
          "source": "scope_out",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "cmos_inverter": {
    "id": "cmos_inverter",
    "name": "CMOS Inverter (Transfer Characteristics)",
    "category": "digital",
    "description": "Complementary PMOS pull-up and NMOS pull-down logic inverter demonstrating rail-to-rail digital switching with zero static current.",
    "difficulty": "Intermediate",
    "tags": [
      "CMOS",
      "Digital",
      "MOSFET",
      "Inverter"
    ],
    "theory": {
      "overview": "When input is 0V (LOW), PMOS conducts and NMOS is cutoff, pulling output to VDD (5V). When input is 5V (HIGH), NMOS conducts and PMOS is cutoff, pulling output to 0V.",
      "formulas": [
        "V_{OH} = V_{DD} = 5.0\\text{ V}",
        "V_{OL} = 0.0\\text{ V}",
        "V_{th, inverter} \\approx \\frac{V_{DD}}{2} = 2.5\\text{ V}"
      ],
      "expectedResults": "Clicking the Logic Input switch toggles output cleanly between 5.00V and 0.00V with sharp transition threshold.",
      "suggestedExperiments": [
        "Open the Characteristic Curve modal on this circuit to plot the classic S-shaped CMOS voltage transfer characteristic (VTC) curve!"
      ]
    },
    "data": {
      "components": {
        "vdd": {
          "id": "vdd",
          "kind": "dc_voltage",
          "label": "VDD (5V)",
          "params": {
            "voltage": 5,
            "rotation": 90
          }
        },
        "pmos": {
          "id": "pmos",
          "kind": "mosfet_p_enh",
          "label": "PMOS Pull-Up",
          "params": {
            "vth": -1.5,
            "kn": 0.002
          }
        },
        "nmos": {
          "id": "nmos",
          "kind": "mosfet_n_enh",
          "label": "NMOS Pull-Down",
          "params": {
            "vth": 1.5,
            "kn": 0.002
          }
        },
        "logic_in": {
          "id": "logic_in",
          "kind": "digital_input",
          "label": "Logic Input (0/1)",
          "params": {
            "logicState": 0
          }
        },
        "logic_out": {
          "id": "logic_out",
          "kind": "digital_output",
          "label": "Logic Probe (Y)",
          "params": {}
        },
        "v_meter": {
          "id": "v_meter",
          "kind": "voltmeter",
          "label": "Analog Output Voltmeter",
          "params": {}
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "vdd",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 60
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "vdd",
            "kind": "dc_voltage",
            "label": "VDD (5V)",
            "params": {
              "voltage": 5,
              "rotation": 90
            }
          }
        },
        {
          "id": "logic_in",
          "type": "customComponent",
          "position": {
            "x": 100,
            "y": 240
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "logic_in",
            "kind": "digital_input",
            "label": "Logic Input (0/1)",
            "params": {
              "logicState": 0
            }
          }
        },
        {
          "id": "pmos",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 120
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "pmos",
            "kind": "mosfet_p_enh",
            "label": "PMOS Pull-Up",
            "params": {
              "vth": -1.5,
              "kn": 0.002
            }
          }
        },
        {
          "id": "nmos",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 320
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "nmos",
            "kind": "mosfet_n_enh",
            "label": "NMOS Pull-Down",
            "params": {
              "vth": 1.5,
              "kn": 0.002
            }
          }
        },
        {
          "id": "logic_out",
          "type": "customComponent",
          "position": {
            "x": 620,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "logic_out",
            "kind": "digital_output",
            "label": "Logic Probe (Y)",
            "params": {}
          }
        },
        {
          "id": "v_meter",
          "type": "customComponent",
          "position": {
            "x": 620,
            "y": 360
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "v_meter",
            "kind": "voltmeter",
            "label": "Analog Output Voltmeter",
            "params": {}
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 480
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "vdd",
          "target": "pmos",
          "sourceHandle": "p",
          "targetHandle": "source",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "logic_in",
          "target": "pmos",
          "sourceHandle": "out",
          "targetHandle": "gate",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "logic_in",
          "target": "nmos",
          "sourceHandle": "out",
          "targetHandle": "gate",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "pmos",
          "target": "nmos",
          "sourceHandle": "drain",
          "targetHandle": "drain",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "pmos",
          "target": "logic_out",
          "sourceHandle": "drain",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "pmos",
          "target": "v_meter",
          "sourceHandle": "drain",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "nmos",
          "target": "gnd",
          "sourceHandle": "source",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "v_meter",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "vdd",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "opamp_inverting_amp": {
    "id": "opamp_inverting_amp",
    "name": "Op-Amp Inverting Amplifier (Gain Av = -5)",
    "category": "analog",
    "description": "Negative feedback operational amplifier demonstrating virtual ground, 180° phase inversion, and precision voltage gain Av = -Rf/Rin = -5.",
    "difficulty": "Beginner",
    "tags": [
      "Op-Amp",
      "Negative Feedback",
      "Amplifier",
      "Virtual Ground"
    ],
    "theory": {
      "overview": "High open-loop gain forces the non-inverting and inverting inputs to equal potential (virtual ground at V- = 0V). Output voltage is determined solely by external resistors.",
      "formulas": [
        "A_v = -\\frac{R_f}{R_{in}} = -\\frac{50\\text{k}\\Omega}{10\\text{k}\\Omega} = -5.0",
        "V_{out} = -5 \\cdot V_{in}",
        "V^- \\approx 0.0\\text{ V} \\quad (\\text{Virtual Ground})"
      ],
      "expectedResults": "A 1.0Vpk input produces a clean 5.0Vpk inverted output with 180° phase shift without clipping against the ±15V internal rails.",
      "suggestedExperiments": [
        "Increase input amplitude to 3.5Vpk; observe hard clipping at ±15V rail limits.",
        "Check the voltage at terminal IN-; it remains locked at 0.00V (virtual ground)."
      ]
    },
    "data": {
      "components": {
        "ac_in": {
          "id": "ac_in",
          "kind": "ac_voltage",
          "label": "AC Input (1V 10Hz)",
          "params": {
            "voltage": 1,
            "frequency": 10,
            "amplitude": 1,
            "waveform": "sine"
          }
        },
        "r_in": {
          "id": "r_in",
          "kind": "resistor",
          "label": "Rin (10kΩ)",
          "params": {
            "resistance": 10000
          }
        },
        "r_f": {
          "id": "r_f",
          "kind": "resistor",
          "label": "Rf (50kΩ)",
          "params": {
            "resistance": 50000
          }
        },
        "opamp1": {
          "id": "opamp1",
          "kind": "opamp",
          "label": "Op-Amp (±15V Rails)",
          "params": {
            "vcc": 15,
            "vee": -15,
            "openLoopGain": 100000
          }
        },
        "r_load": {
          "id": "r_load",
          "kind": "resistor",
          "label": "Load (10kΩ)",
          "params": {
            "resistance": 10000,
            "rotation": 90
          }
        },
        "scope_in": {
          "id": "scope_in",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Vin)",
          "params": {
            "scopeChannel": 1
          }
        },
        "scope_out": {
          "id": "scope_out",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Vout)",
          "params": {
            "scopeChannel": 2
          }
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "ac_in",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_in",
            "kind": "ac_voltage",
            "label": "AC Input (1V 10Hz)",
            "params": {
              "voltage": 1,
              "frequency": 10,
              "amplitude": 1,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "r_in",
          "type": "customComponent",
          "position": {
            "x": 280,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_in",
            "kind": "resistor",
            "label": "Rin (10kΩ)",
            "params": {
              "resistance": 10000
            }
          }
        },
        {
          "id": "r_f",
          "type": "customComponent",
          "position": {
            "x": 480,
            "y": 60
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_f",
            "kind": "resistor",
            "label": "Rf (50kΩ)",
            "params": {
              "resistance": 50000
            }
          }
        },
        {
          "id": "opamp1",
          "type": "customComponent",
          "position": {
            "x": 480,
            "y": 220
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "opamp1",
            "kind": "opamp",
            "label": "Op-Amp (±15V Rails)",
            "params": {
              "vcc": 15,
              "vee": -15,
              "openLoopGain": 100000
            }
          }
        },
        {
          "id": "r_load",
          "type": "customComponent",
          "position": {
            "x": 740,
            "y": 220
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_load",
            "kind": "resistor",
            "label": "Load (10kΩ)",
            "params": {
              "resistance": 10000,
              "rotation": 90
            }
          }
        },
        {
          "id": "scope_in",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_in",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Vin)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "scope_out",
          "type": "customComponent",
          "position": {
            "x": 740,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_out",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Vout)",
            "params": {
              "scopeChannel": 2
            }
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 380,
            "y": 420
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "ac_in",
          "target": "r_in",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "r_in",
          "target": "opamp1",
          "sourceHandle": "n",
          "targetHandle": "inn",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "r_in",
          "target": "r_f",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "r_f",
          "target": "opamp1",
          "sourceHandle": "n",
          "targetHandle": "out",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "opamp1",
          "target": "r_load",
          "sourceHandle": "out",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "opamp1",
          "target": "gnd",
          "sourceHandle": "inp",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "ac_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "r_load",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "scope_in",
          "target": "ac_in",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "scope_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "scope_out",
          "target": "opamp1",
          "sourceHandle": "p",
          "targetHandle": "out",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e12",
          "source": "scope_out",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "opamp_non_inverting_amp": {
    "id": "opamp_non_inverting_amp",
    "name": "Op-Amp Non-Inverting Amplifier (Gain Av = +3)",
    "category": "analog",
    "description": "Non-inverting op-amp voltage amplifier featuring infinite input impedance, zero phase shift, and closed-loop gain Av = 1 + Rf/R1 = +3.",
    "difficulty": "Beginner",
    "tags": [
      "Op-Amp",
      "Negative Feedback",
      "Amplifier",
      "High Impedance"
    ],
    "theory": {
      "overview": "The input signal connects directly to the non-inverting input V+, resulting in near-infinite input impedance and in-phase output.",
      "formulas": [
        "A_v = 1 + \\frac{R_f}{R_1} = 1 + \\frac{20\\text{k}\\Omega}{10\\text{k}\\Omega} = +3.0",
        "V_{out} = 3.0 \\cdot V_{in}",
        "\\phi = 0^\\circ \\quad (\\text{In-Phase Output})"
      ],
      "expectedResults": "A 1.0Vpk input sine wave produces an in-phase 3.0Vpk output without distortion.",
      "suggestedExperiments": [
        "Remove R1 and short Rf to convert the circuit into a unity-gain voltage follower (buffer)."
      ]
    },
    "data": {
      "components": {
        "ac_in": {
          "id": "ac_in",
          "kind": "ac_voltage",
          "label": "AC Input (1V 10Hz)",
          "params": {
            "voltage": 1,
            "frequency": 10,
            "amplitude": 1,
            "waveform": "sine"
          }
        },
        "r1": {
          "id": "r1",
          "kind": "resistor",
          "label": "R1 (10kΩ)",
          "params": {
            "resistance": 10000,
            "rotation": 90
          }
        },
        "r_f": {
          "id": "r_f",
          "kind": "resistor",
          "label": "Rf (20kΩ)",
          "params": {
            "resistance": 20000
          }
        },
        "opamp1": {
          "id": "opamp1",
          "kind": "opamp",
          "label": "Op-Amp (±15V Rails)",
          "params": {
            "vcc": 15,
            "vee": -15,
            "openLoopGain": 100000
          }
        },
        "r_load": {
          "id": "r_load",
          "kind": "resistor",
          "label": "Load (10kΩ)",
          "params": {
            "resistance": 10000,
            "rotation": 90
          }
        },
        "scope_in": {
          "id": "scope_in",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Vin)",
          "params": {
            "scopeChannel": 1
          }
        },
        "scope_out": {
          "id": "scope_out",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Vout)",
          "params": {
            "scopeChannel": 2
          }
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "ac_in",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_in",
            "kind": "ac_voltage",
            "label": "AC Input (1V 10Hz)",
            "params": {
              "voltage": 1,
              "frequency": 10,
              "amplitude": 1,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "opamp1",
          "type": "customComponent",
          "position": {
            "x": 380,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "opamp1",
            "kind": "opamp",
            "label": "Op-Amp (±15V Rails)",
            "params": {
              "vcc": 15,
              "vee": -15,
              "openLoopGain": 100000
            }
          }
        },
        {
          "id": "r1",
          "type": "customComponent",
          "position": {
            "x": 380,
            "y": 360
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r1",
            "kind": "resistor",
            "label": "R1 (10kΩ)",
            "params": {
              "resistance": 10000,
              "rotation": 90
            }
          }
        },
        {
          "id": "r_f",
          "type": "customComponent",
          "position": {
            "x": 560,
            "y": 100
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_f",
            "kind": "resistor",
            "label": "Rf (20kΩ)",
            "params": {
              "resistance": 20000
            }
          }
        },
        {
          "id": "r_load",
          "type": "customComponent",
          "position": {
            "x": 720,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_load",
            "kind": "resistor",
            "label": "Load (10kΩ)",
            "params": {
              "resistance": 10000,
              "rotation": 90
            }
          }
        },
        {
          "id": "scope_in",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_in",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Vin)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "scope_out",
          "type": "customComponent",
          "position": {
            "x": 720,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_out",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Vout)",
            "params": {
              "scopeChannel": 2
            }
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 240,
            "y": 480
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "ac_in",
          "target": "opamp1",
          "sourceHandle": "p",
          "targetHandle": "inp",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "opamp1",
          "target": "r1",
          "sourceHandle": "inn",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "opamp1",
          "target": "r_f",
          "sourceHandle": "inn",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "r_f",
          "target": "opamp1",
          "sourceHandle": "n",
          "targetHandle": "out",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "opamp1",
          "target": "r_load",
          "sourceHandle": "out",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "r1",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "ac_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "r_load",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "scope_in",
          "target": "ac_in",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "scope_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "scope_out",
          "target": "opamp1",
          "sourceHandle": "p",
          "targetHandle": "out",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e12",
          "source": "scope_out",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "opamp_active_low_pass": {
    "id": "opamp_active_low_pass",
    "name": "Op-Amp 1st-Order Active Low-Pass Filter",
    "category": "analog",
    "description": "First-order active low-pass filter with feedback capacitor Cf eliminating loading effects and providing unity passband gain.",
    "difficulty": "Intermediate",
    "tags": [
      "Op-Amp",
      "Active Filter",
      "Low-Pass"
    ],
    "theory": {
      "overview": "Combines an inverting op-amp amplifier with a feedback capacitor Cf in parallel with Rf. At DC, gain is -Rf/Rin; above cutoff, gain rolls off at -20 dB/decade.",
      "formulas": [
        "f_c = \\frac{1}{2\\pi R_f C_f} = \\frac{1}{2\\pi (10\\text{k}\\Omega)(0.1\\mu\\text{F})} \\approx 159.15\\text{ Hz}",
        "A_{v, 0} = -\\frac{R_f}{R_{in}} = -1.0"
      ],
      "expectedResults": "At 10 Hz (in passband), Vout ≈ 2.0Vpk (inverting -2.0V) with virtually zero distortion. Sweeping toward cutoff (159 Hz) and 1 kHz attenuates Vout down to ~0.3Vpk.",
      "suggestedExperiments": [
        "Observe the difference in attenuation rate compared to a passive filter when driving a small 500Ω load resistor."
      ]
    },
    "data": {
      "components": {
        "ac_in": {
          "id": "ac_in",
          "kind": "ac_voltage",
          "label": "AC Input (2V 10Hz)",
          "params": {
            "voltage": 2,
            "frequency": 10,
            "amplitude": 2,
            "waveform": "sine"
          }
        },
        "r_in": {
          "id": "r_in",
          "kind": "resistor",
          "label": "Rin (10kΩ)",
          "params": {
            "resistance": 10000
          }
        },
        "r_f": {
          "id": "r_f",
          "kind": "resistor",
          "label": "Rf (10kΩ)",
          "params": {
            "resistance": 10000
          }
        },
        "c_f": {
          "id": "c_f",
          "kind": "capacitor",
          "label": "Cf (0.1µF)",
          "params": {
            "capacitance": 1e-7
          }
        },
        "opamp1": {
          "id": "opamp1",
          "kind": "opamp",
          "label": "Op-Amp (±15V)",
          "params": {
            "vcc": 15,
            "vee": -15,
            "openLoopGain": 100000
          }
        },
        "r_load": {
          "id": "r_load",
          "kind": "resistor",
          "label": "Load (10kΩ)",
          "params": {
            "resistance": 10000,
            "rotation": 90
          }
        },
        "scope_in": {
          "id": "scope_in",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Vin)",
          "params": {
            "scopeChannel": 1
          }
        },
        "scope_out": {
          "id": "scope_out",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Vout)",
          "params": {
            "scopeChannel": 2
          }
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "ac_in",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "ac_in",
            "kind": "ac_voltage",
            "label": "AC Input (2V 10Hz)",
            "params": {
              "voltage": 2,
              "frequency": 10,
              "amplitude": 2,
              "waveform": "sine"
            }
          }
        },
        {
          "id": "r_in",
          "type": "customComponent",
          "position": {
            "x": 280,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_in",
            "kind": "resistor",
            "label": "Rin (10kΩ)",
            "params": {
              "resistance": 10000
            }
          }
        },
        {
          "id": "r_f",
          "type": "customComponent",
          "position": {
            "x": 480,
            "y": 40
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_f",
            "kind": "resistor",
            "label": "Rf (10kΩ)",
            "params": {
              "resistance": 10000
            }
          }
        },
        {
          "id": "c_f",
          "type": "customComponent",
          "position": {
            "x": 480,
            "y": 120
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "c_f",
            "kind": "capacitor",
            "label": "Cf (0.1µF)",
            "params": {
              "capacitance": 1e-7
            }
          }
        },
        {
          "id": "opamp1",
          "type": "customComponent",
          "position": {
            "x": 480,
            "y": 240
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "opamp1",
            "kind": "opamp",
            "label": "Op-Amp (±15V)",
            "params": {
              "vcc": 15,
              "vee": -15,
              "openLoopGain": 100000
            }
          }
        },
        {
          "id": "r_load",
          "type": "customComponent",
          "position": {
            "x": 740,
            "y": 240
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_load",
            "kind": "resistor",
            "label": "Load (10kΩ)",
            "params": {
              "resistance": 10000,
              "rotation": 90
            }
          }
        },
        {
          "id": "scope_in",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_in",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Vin)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "scope_out",
          "type": "customComponent",
          "position": {
            "x": 740,
            "y": -80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_out",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Vout)",
            "params": {
              "scopeChannel": 2
            }
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 380,
            "y": 440
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "ac_in",
          "target": "r_in",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "r_in",
          "target": "opamp1",
          "sourceHandle": "n",
          "targetHandle": "inn",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "r_in",
          "target": "r_f",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "r_in",
          "target": "c_f",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "r_f",
          "target": "opamp1",
          "sourceHandle": "n",
          "targetHandle": "out",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "c_f",
          "target": "opamp1",
          "sourceHandle": "n",
          "targetHandle": "out",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "opamp1",
          "target": "r_load",
          "sourceHandle": "out",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "opamp1",
          "target": "gnd",
          "sourceHandle": "inp",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "ac_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "r_load",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "scope_in",
          "target": "ac_in",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e12",
          "source": "scope_in",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e13",
          "source": "scope_out",
          "target": "opamp1",
          "sourceHandle": "p",
          "targetHandle": "out",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e14",
          "source": "scope_out",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "opamp_relaxation_oscillator": {
    "id": "opamp_relaxation_oscillator",
    "name": "Op-Amp Astable Relaxation Oscillator",
    "category": "analog",
    "description": "Self-starting square-wave generator combining Schmitt-trigger positive hysteresis feedback with an RC timing negative feedback loop.",
    "difficulty": "Advanced",
    "tags": [
      "Op-Amp",
      "Oscillator",
      "Astable Multivibrator",
      "Positive Feedback"
    ],
    "theory": {
      "overview": "Uses positive feedback via R1/R2 to create upper and lower trip thresholds (±Vsat/2) and negative feedback via R/C to generate continuous square and exponential triangle oscillations without external inputs.",
      "formulas": [
        "\\beta = \\frac{R_1}{R_1 + R_2} = \\frac{10\\text{k}\\Omega}{10\\text{k}\\Omega + 10\\text{k}\\Omega} = 0.5",
        "T = 2 R C \\ln\\left(\\frac{1 + \\beta}{1 - \\beta}\\right) = 2 (100\\text{k}\\Omega)(0.1\\mu\\text{F}) \\ln(3) \\approx 22\\text{ ms}",
        "f_{osc} = \\frac{1}{T} \\approx 45.5\\text{ Hz}"
      ],
      "expectedResults": "On the oscilloscope, CH1 shows a square wave alternating between +15V and -15V. CH2 shows a triangular charging ramp bouncing between ±7.5V.",
      "suggestedExperiments": [
        "Decrease timing resistor R to 50kΩ to double the oscillation frequency to ~91 Hz."
      ]
    },
    "data": {
      "components": {
        "opamp1": {
          "id": "opamp1",
          "kind": "opamp",
          "label": "Op-Amp (±15V)",
          "params": {
            "vcc": 15,
            "vee": -15,
            "openLoopGain": 100000
          }
        },
        "r_timing": {
          "id": "r_timing",
          "kind": "resistor",
          "label": "Timing R (100kΩ)",
          "params": {
            "resistance": 100000
          }
        },
        "c_timing": {
          "id": "c_timing",
          "kind": "capacitor",
          "label": "Timing C (0.1µF)",
          "params": {
            "capacitance": 1e-7,
            "rotation": 90
          }
        },
        "r1": {
          "id": "r1",
          "kind": "resistor",
          "label": "Hysteresis R1 (10kΩ)",
          "params": {
            "resistance": 10000,
            "rotation": 90
          }
        },
        "r2": {
          "id": "r2",
          "kind": "resistor",
          "label": "Feedback R2 (10kΩ)",
          "params": {
            "resistance": 10000
          }
        },
        "scope_square": {
          "id": "scope_square",
          "kind": "oscilloscope",
          "label": "Scope CH1 (Square Out)",
          "params": {
            "scopeChannel": 1
          }
        },
        "scope_tri": {
          "id": "scope_tri",
          "kind": "oscilloscope",
          "label": "Scope CH2 (Cap Triangle)",
          "params": {
            "scopeChannel": 2
          }
        },
        "gnd": {
          "id": "gnd",
          "kind": "ground",
          "label": "Ground (0V)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "opamp1",
          "type": "customComponent",
          "position": {
            "x": 420,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "opamp1",
            "kind": "opamp",
            "label": "Op-Amp (±15V)",
            "params": {
              "vcc": 15,
              "vee": -15,
              "openLoopGain": 100000
            }
          }
        },
        {
          "id": "r_timing",
          "type": "customComponent",
          "position": {
            "x": 420,
            "y": 60
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r_timing",
            "kind": "resistor",
            "label": "Timing R (100kΩ)",
            "params": {
              "resistance": 100000
            }
          }
        },
        {
          "id": "c_timing",
          "type": "customComponent",
          "position": {
            "x": 220,
            "y": 180
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "c_timing",
            "kind": "capacitor",
            "label": "Timing C (0.1µF)",
            "params": {
              "capacitance": 1e-7,
              "rotation": 90
            }
          }
        },
        {
          "id": "r2",
          "type": "customComponent",
          "position": {
            "x": 420,
            "y": 340
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r2",
            "kind": "resistor",
            "label": "Feedback R2 (10kΩ)",
            "params": {
              "resistance": 10000
            }
          }
        },
        {
          "id": "r1",
          "type": "customComponent",
          "position": {
            "x": 220,
            "y": 340
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "r1",
            "kind": "resistor",
            "label": "Hysteresis R1 (10kΩ)",
            "params": {
              "resistance": 10000,
              "rotation": 90
            }
          }
        },
        {
          "id": "scope_square",
          "type": "customComponent",
          "position": {
            "x": 680,
            "y": 80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_square",
            "kind": "oscilloscope",
            "label": "Scope CH1 (Square Out)",
            "params": {
              "scopeChannel": 1
            }
          }
        },
        {
          "id": "scope_tri",
          "type": "customComponent",
          "position": {
            "x": 220,
            "y": 20
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "scope_tri",
            "kind": "oscilloscope",
            "label": "Scope CH2 (Cap Triangle)",
            "params": {
              "scopeChannel": 2
            }
          }
        },
        {
          "id": "gnd",
          "type": "customComponent",
          "position": {
            "x": 220,
            "y": 480
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "gnd",
            "kind": "ground",
            "label": "Ground (0V)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "opamp1",
          "target": "r_timing",
          "sourceHandle": "out",
          "targetHandle": "n",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "r_timing",
          "target": "opamp1",
          "sourceHandle": "p",
          "targetHandle": "inn",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "r_timing",
          "target": "c_timing",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "c_timing",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "opamp1",
          "target": "r2",
          "sourceHandle": "out",
          "targetHandle": "n",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "r2",
          "target": "opamp1",
          "sourceHandle": "p",
          "targetHandle": "inp",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "r2",
          "target": "r1",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "r1",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "scope_square",
          "target": "opamp1",
          "sourceHandle": "p",
          "targetHandle": "out",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "scope_square",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "scope_tri",
          "target": "c_timing",
          "sourceHandle": "p",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e12",
          "source": "scope_tri",
          "target": "gnd",
          "sourceHandle": "n",
          "targetHandle": "p",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "full_adder": {
    "id": "full_adder",
    "name": "Full Adder (3-Input Binary Logic)",
    "category": "digital",
    "description": "Combinational 3-input binary adder with inputs A, B, and Cin producing Sum and Carry-out outputs.",
    "difficulty": "Beginner",
    "tags": [
      "Digital",
      "Arithmetic",
      "Combinational",
      "Adders"
    ],
    "theory": {
      "overview": "Computes arithmetic sum of three binary bits using XOR, AND, and OR gates.",
      "formulas": [
        "\\text{Sum} = A \\oplus B \\oplus C_{in}",
        "\\text{C}_{out} = (A \\cdot B) + (C_{in} \\cdot (A \\oplus B))"
      ],
      "expectedResults": "Toggling switches verifies all 8 binary combinations from 0+0+0=(0,0) to 1+1+1=(1,1).",
      "suggestedExperiments": [
        "Open the Truth Table Analyzer to generate the complete 8-row truth table in one click."
      ]
    },
    "data": {
      "components": {
        "sw_a": {
          "id": "sw_a",
          "kind": "digital_input",
          "label": "Input A",
          "params": {
            "logicState": 1
          }
        },
        "sw_b": {
          "id": "sw_b",
          "kind": "digital_input",
          "label": "Input B",
          "params": {
            "logicState": 1
          }
        },
        "sw_cin": {
          "id": "sw_cin",
          "kind": "digital_input",
          "label": "Input Cin",
          "params": {
            "logicState": 0
          }
        },
        "xor1": {
          "id": "xor1",
          "kind": "gate_xor",
          "label": "XOR Gate 1",
          "params": {}
        },
        "xor2": {
          "id": "xor2",
          "kind": "gate_xor",
          "label": "XOR Gate 2 (Sum)",
          "params": {}
        },
        "and1": {
          "id": "and1",
          "kind": "gate_and",
          "label": "AND Gate 1",
          "params": {}
        },
        "and2": {
          "id": "and2",
          "kind": "gate_and",
          "label": "AND Gate 2",
          "params": {}
        },
        "or1": {
          "id": "or1",
          "kind": "gate_or",
          "label": "OR Gate (Cout)",
          "params": {}
        },
        "out_sum": {
          "id": "out_sum",
          "kind": "digital_output",
          "label": "Probe SUM",
          "params": {}
        },
        "out_cout": {
          "id": "out_cout",
          "kind": "digital_output",
          "label": "Probe COUT",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "sw_a",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "sw_a",
            "kind": "digital_input",
            "label": "Input A",
            "params": {
              "logicState": 1
            }
          }
        },
        {
          "id": "sw_b",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 220
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "sw_b",
            "kind": "digital_input",
            "label": "Input B",
            "params": {
              "logicState": 1
            }
          }
        },
        {
          "id": "sw_cin",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 360
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "sw_cin",
            "kind": "digital_input",
            "label": "Input Cin",
            "params": {
              "logicState": 0
            }
          }
        },
        {
          "id": "xor1",
          "type": "customComponent",
          "position": {
            "x": 320,
            "y": 140
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "xor1",
            "kind": "gate_xor",
            "label": "XOR Gate 1",
            "params": {}
          }
        },
        {
          "id": "and1",
          "type": "customComponent",
          "position": {
            "x": 320,
            "y": 280
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "and1",
            "kind": "gate_and",
            "label": "AND Gate 1",
            "params": {}
          }
        },
        {
          "id": "xor2",
          "type": "customComponent",
          "position": {
            "x": 560,
            "y": 140
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "xor2",
            "kind": "gate_xor",
            "label": "XOR Gate 2 (Sum)",
            "params": {}
          }
        },
        {
          "id": "and2",
          "type": "customComponent",
          "position": {
            "x": 560,
            "y": 280
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "and2",
            "kind": "gate_and",
            "label": "AND Gate 2",
            "params": {}
          }
        },
        {
          "id": "or1",
          "type": "customComponent",
          "position": {
            "x": 780,
            "y": 340
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "or1",
            "kind": "gate_or",
            "label": "OR Gate (Cout)",
            "params": {}
          }
        },
        {
          "id": "out_sum",
          "type": "customComponent",
          "position": {
            "x": 780,
            "y": 140
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "out_sum",
            "kind": "digital_output",
            "label": "Probe SUM",
            "params": {}
          }
        },
        {
          "id": "out_cout",
          "type": "customComponent",
          "position": {
            "x": 980,
            "y": 340
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "out_cout",
            "kind": "digital_output",
            "label": "Probe COUT",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "sw_a",
          "target": "xor1",
          "sourceHandle": "out",
          "targetHandle": "A",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "sw_b",
          "target": "xor1",
          "sourceHandle": "out",
          "targetHandle": "B",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "sw_a",
          "target": "and1",
          "sourceHandle": "out",
          "targetHandle": "A",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "sw_b",
          "target": "and1",
          "sourceHandle": "out",
          "targetHandle": "B",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "xor1",
          "target": "xor2",
          "sourceHandle": "out",
          "targetHandle": "A",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "sw_cin",
          "target": "xor2",
          "sourceHandle": "out",
          "targetHandle": "B",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "xor1",
          "target": "and2",
          "sourceHandle": "out",
          "targetHandle": "A",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "sw_cin",
          "target": "and2",
          "sourceHandle": "out",
          "targetHandle": "B",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "xor2",
          "target": "out_sum",
          "sourceHandle": "out",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "and1",
          "target": "or1",
          "sourceHandle": "out",
          "targetHandle": "A",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "and2",
          "target": "or1",
          "sourceHandle": "out",
          "targetHandle": "B",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e12",
          "source": "or1",
          "target": "out_cout",
          "sourceHandle": "out",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "mux_4to1_selector": {
    "id": "mux_4to1_selector",
    "name": "4-to-1 Multiplexer Data Selector",
    "category": "digital",
    "description": "Digital data selector steering one of 4 data inputs (I0..I3) to output Y according to 2-bit select lines S0 and S1.",
    "difficulty": "Beginner",
    "tags": [
      "Digital",
      "MSI",
      "Multiplexer",
      "Data Selector"
    ],
    "theory": {
      "overview": "A digital switch selecting one input line out of several and directing it to a single output line based on binary address bits.",
      "formulas": [
        "Y = I_0\\bar{S_1}\\bar{S_0} + I_1\\bar{S_1}S_0 + I_2 S_1\\bar{S_0} + I_3 S_1 S_0"
      ],
      "expectedResults": "Select S1=1, S0=0 routes data line I2 directly to probe Y.",
      "suggestedExperiments": [
        "Toggle data switches I0..I3 to different bits and verify that output Y reflects the selected line exactly."
      ]
    },
    "data": {
      "components": {
        "in_d0": {
          "id": "in_d0",
          "kind": "digital_input",
          "label": "Data I0 (0)",
          "params": {
            "logicState": 0
          }
        },
        "in_d1": {
          "id": "in_d1",
          "kind": "digital_input",
          "label": "Data I1 (1)",
          "params": {
            "logicState": 1
          }
        },
        "in_d2": {
          "id": "in_d2",
          "kind": "digital_input",
          "label": "Data I2 (0)",
          "params": {
            "logicState": 0
          }
        },
        "in_d3": {
          "id": "in_d3",
          "kind": "digital_input",
          "label": "Data I3 (1)",
          "params": {
            "logicState": 1
          }
        },
        "sw_s0": {
          "id": "sw_s0",
          "kind": "digital_input",
          "label": "Select S0",
          "params": {
            "logicState": 1
          }
        },
        "sw_s1": {
          "id": "sw_s1",
          "kind": "digital_input",
          "label": "Select S1",
          "params": {
            "logicState": 0
          }
        },
        "mux1": {
          "id": "mux1",
          "kind": "mux_4to1",
          "label": "4:1 MUX",
          "params": {}
        },
        "out_y": {
          "id": "out_y",
          "kind": "digital_output",
          "label": "Output (Y)",
          "params": {}
        },
        "out_ybar": {
          "id": "out_ybar",
          "kind": "digital_output",
          "label": "Output (Ȳ)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "in_d0",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 40
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "in_d0",
            "kind": "digital_input",
            "label": "Data I0 (0)",
            "params": {
              "logicState": 0
            }
          }
        },
        {
          "id": "in_d1",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 160
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "in_d1",
            "kind": "digital_input",
            "label": "Data I1 (1)",
            "params": {
              "logicState": 1
            }
          }
        },
        {
          "id": "in_d2",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 280
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "in_d2",
            "kind": "digital_input",
            "label": "Data I2 (0)",
            "params": {
              "logicState": 0
            }
          }
        },
        {
          "id": "in_d3",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 400
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "in_d3",
            "kind": "digital_input",
            "label": "Data I3 (1)",
            "params": {
              "logicState": 1
            }
          }
        },
        {
          "id": "sw_s0",
          "type": "customComponent",
          "position": {
            "x": 280,
            "y": 440
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "sw_s0",
            "kind": "digital_input",
            "label": "Select S0",
            "params": {
              "logicState": 1
            }
          }
        },
        {
          "id": "sw_s1",
          "type": "customComponent",
          "position": {
            "x": 440,
            "y": 440
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "sw_s1",
            "kind": "digital_input",
            "label": "Select S1",
            "params": {
              "logicState": 0
            }
          }
        },
        {
          "id": "mux1",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "mux1",
            "kind": "mux_4to1",
            "label": "4:1 MUX",
            "params": {}
          }
        },
        {
          "id": "out_y",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 160
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "out_y",
            "kind": "digital_output",
            "label": "Output (Y)",
            "params": {}
          }
        },
        {
          "id": "out_ybar",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 280
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "out_ybar",
            "kind": "digital_output",
            "label": "Output (Ȳ)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "in_d0",
          "target": "mux1",
          "sourceHandle": "out",
          "targetHandle": "I0",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "in_d1",
          "target": "mux1",
          "sourceHandle": "out",
          "targetHandle": "I1",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "in_d2",
          "target": "mux1",
          "sourceHandle": "out",
          "targetHandle": "I2",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "in_d3",
          "target": "mux1",
          "sourceHandle": "out",
          "targetHandle": "I3",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "sw_s0",
          "target": "mux1",
          "sourceHandle": "out",
          "targetHandle": "S0",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "sw_s1",
          "target": "mux1",
          "sourceHandle": "out",
          "targetHandle": "S1",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "mux1",
          "target": "out_y",
          "sourceHandle": "Y",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "mux1",
          "target": "out_ybar",
          "sourceHandle": "Ybar",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "decoder_bcd_7seg_display": {
    "id": "decoder_bcd_7seg_display",
    "name": "BCD to 7-Segment Decoder",
    "category": "digital",
    "description": "Decodes a 4-bit binary-coded decimal (BCD) number into individual 7-segment display drives a through g.",
    "difficulty": "Intermediate",
    "tags": [
      "Digital",
      "Decoder",
      "Display",
      "BCD"
    ],
    "theory": {
      "overview": "Converts 4 binary digits (A, B, C, D) representing decimals 0–9 into seven outputs (a–g) configured to illuminate standard 7-segment LED displays.",
      "formulas": [
        "\\text{Decimal } 0 \\implies a,b,c,d,e,f=1; \\quad g=0",
        "\\text{Decimal } 1 \\implies b,c=1; \\quad a,d,e,f,g=0",
        "\\text{Decimal } 8 \\implies a,b,c,d,e,f,g=1"
      ],
      "expectedResults": "Setting A=1, B=0, C=1, D=0 (decimal 5) lights segments a, c, d, f, g.",
      "suggestedExperiments": [
        "Step through binary codes 0000 to 1001 to observe all digits from 0 to 9."
      ]
    },
    "data": {
      "components": {
        "sw_a": {
          "id": "sw_a",
          "kind": "digital_input",
          "label": "BCD A (LSB)",
          "params": {
            "logicState": 1
          }
        },
        "sw_b": {
          "id": "sw_b",
          "kind": "digital_input",
          "label": "BCD B",
          "params": {
            "logicState": 0
          }
        },
        "sw_c": {
          "id": "sw_c",
          "kind": "digital_input",
          "label": "BCD C",
          "params": {
            "logicState": 1
          }
        },
        "sw_d": {
          "id": "sw_d",
          "kind": "digital_input",
          "label": "BCD D (MSB)",
          "params": {
            "logicState": 0
          }
        },
        "dec1": {
          "id": "dec1",
          "kind": "decoder_bcd_to_7seg",
          "label": "BCD Decoder",
          "params": {}
        },
        "seg_a": {
          "id": "seg_a",
          "kind": "digital_output",
          "label": "Segment a",
          "params": {}
        },
        "seg_b": {
          "id": "seg_b",
          "kind": "digital_output",
          "label": "Segment b",
          "params": {}
        },
        "seg_c": {
          "id": "seg_c",
          "kind": "digital_output",
          "label": "Segment c",
          "params": {}
        },
        "seg_d": {
          "id": "seg_d",
          "kind": "digital_output",
          "label": "Segment d",
          "params": {}
        },
        "seg_e": {
          "id": "seg_e",
          "kind": "digital_output",
          "label": "Segment e",
          "params": {}
        },
        "seg_f": {
          "id": "seg_f",
          "kind": "digital_output",
          "label": "Segment f",
          "params": {}
        },
        "seg_g": {
          "id": "seg_g",
          "kind": "digital_output",
          "label": "Segment g",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "sw_a",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "sw_a",
            "kind": "digital_input",
            "label": "BCD A (LSB)",
            "params": {
              "logicState": 1
            }
          }
        },
        {
          "id": "sw_b",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "sw_b",
            "kind": "digital_input",
            "label": "BCD B",
            "params": {
              "logicState": 0
            }
          }
        },
        {
          "id": "sw_c",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 320
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "sw_c",
            "kind": "digital_input",
            "label": "BCD C",
            "params": {
              "logicState": 1
            }
          }
        },
        {
          "id": "sw_d",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 440
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "sw_d",
            "kind": "digital_input",
            "label": "BCD D (MSB)",
            "params": {
              "logicState": 0
            }
          }
        },
        {
          "id": "dec1",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 240
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "dec1",
            "kind": "decoder_bcd_to_7seg",
            "label": "BCD Decoder",
            "params": {}
          }
        },
        {
          "id": "seg_a",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 40
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "seg_a",
            "kind": "digital_output",
            "label": "Segment a",
            "params": {}
          }
        },
        {
          "id": "seg_b",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 120
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "seg_b",
            "kind": "digital_output",
            "label": "Segment b",
            "params": {}
          }
        },
        {
          "id": "seg_c",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "seg_c",
            "kind": "digital_output",
            "label": "Segment c",
            "params": {}
          }
        },
        {
          "id": "seg_d",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 280
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "seg_d",
            "kind": "digital_output",
            "label": "Segment d",
            "params": {}
          }
        },
        {
          "id": "seg_e",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 360
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "seg_e",
            "kind": "digital_output",
            "label": "Segment e",
            "params": {}
          }
        },
        {
          "id": "seg_f",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 440
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "seg_f",
            "kind": "digital_output",
            "label": "Segment f",
            "params": {}
          }
        },
        {
          "id": "seg_g",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 520
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "seg_g",
            "kind": "digital_output",
            "label": "Segment g",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "sw_a",
          "target": "dec1",
          "sourceHandle": "out",
          "targetHandle": "A",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "sw_b",
          "target": "dec1",
          "sourceHandle": "out",
          "targetHandle": "B",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "sw_c",
          "target": "dec1",
          "sourceHandle": "out",
          "targetHandle": "C",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "sw_d",
          "target": "dec1",
          "sourceHandle": "out",
          "targetHandle": "D",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "dec1",
          "target": "seg_a",
          "sourceHandle": "a",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "dec1",
          "target": "seg_b",
          "sourceHandle": "b",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e7",
          "source": "dec1",
          "target": "seg_c",
          "sourceHandle": "c",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e8",
          "source": "dec1",
          "target": "seg_d",
          "sourceHandle": "d",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e9",
          "source": "dec1",
          "target": "seg_e",
          "sourceHandle": "e",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e10",
          "source": "dec1",
          "target": "seg_f",
          "sourceHandle": "f",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e11",
          "source": "dec1",
          "target": "seg_g",
          "sourceHandle": "g",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "counter_4bit_clock": {
    "id": "counter_4bit_clock",
    "name": "4-Bit Binary Ripple Counter",
    "category": "digital",
    "description": "Digital 4-bit synchronous/ripple binary counter driven by a 5Hz clock source, displaying continuous binary counting from 0000 to 1111.",
    "difficulty": "Intermediate",
    "tags": [
      "Digital",
      "Sequential",
      "Counter",
      "Clock"
    ],
    "theory": {
      "overview": "Counts positive clock pulses. With each clock tick, the state advances: Q0 toggles at f/2, Q1 at f/4, Q2 at f/8, and Q3 at f/16.",
      "formulas": [
        "f_{Q0} = \\frac{f_{clk}}{2}, \\quad f_{Q1} = \\frac{f_{clk}}{4}, \\quad f_{Q2} = \\frac{f_{clk}}{8}, \\quad f_{Q3} = \\frac{f_{clk}}{16}",
        "\\text{Modulus } = 2^4 = 16"
      ],
      "expectedResults": "Digital probes cycle through binary numbers 0 through 15. The Logic Analyzer displays classic power-of-two square wave division.",
      "suggestedExperiments": [
        "Open the Logic Analyzer modal to see all 4 counter channels plotted on a multi-trace digital timing diagram."
      ]
    },
    "data": {
      "components": {
        "clk1": {
          "id": "clk1",
          "kind": "clock_source",
          "label": "Clock Generator (5Hz)",
          "params": {
            "pulsePeriod": 0.2,
            "dutyCycle": 50
          }
        },
        "rst_sw": {
          "id": "rst_sw",
          "kind": "digital_input",
          "label": "Reset (CLR)",
          "params": {
            "logicState": 0
          }
        },
        "counter1": {
          "id": "counter1",
          "kind": "counter_4bit",
          "label": "4-Bit Counter",
          "params": {}
        },
        "probe_q0": {
          "id": "probe_q0",
          "kind": "digital_output",
          "label": "Q0 (LSB)",
          "params": {}
        },
        "probe_q1": {
          "id": "probe_q1",
          "kind": "digital_output",
          "label": "Q1",
          "params": {}
        },
        "probe_q2": {
          "id": "probe_q2",
          "kind": "digital_output",
          "label": "Q2",
          "params": {}
        },
        "probe_q3": {
          "id": "probe_q3",
          "kind": "digital_output",
          "label": "Q3 (MSB)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "clk1",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 160
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "clk1",
            "kind": "clock_source",
            "label": "Clock Generator (5Hz)",
            "params": {
              "pulsePeriod": 0.2,
              "dutyCycle": 50
            }
          }
        },
        {
          "id": "rst_sw",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 320
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "rst_sw",
            "kind": "digital_input",
            "label": "Reset (CLR)",
            "params": {
              "logicState": 0
            }
          }
        },
        {
          "id": "counter1",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 220
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "counter1",
            "kind": "counter_4bit",
            "label": "4-Bit Counter",
            "params": {}
          }
        },
        {
          "id": "probe_q0",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 80
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "probe_q0",
            "kind": "digital_output",
            "label": "Q0 (LSB)",
            "params": {}
          }
        },
        {
          "id": "probe_q1",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 180
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "probe_q1",
            "kind": "digital_output",
            "label": "Q1",
            "params": {}
          }
        },
        {
          "id": "probe_q2",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 280
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "probe_q2",
            "kind": "digital_output",
            "label": "Q2",
            "params": {}
          }
        },
        {
          "id": "probe_q3",
          "type": "customComponent",
          "position": {
            "x": 640,
            "y": 380
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "probe_q3",
            "kind": "digital_output",
            "label": "Q3 (MSB)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "clk1",
          "target": "counter1",
          "sourceHandle": "out",
          "targetHandle": "CLK",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "rst_sw",
          "target": "counter1",
          "sourceHandle": "out",
          "targetHandle": "CLR",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "counter1",
          "target": "probe_q0",
          "sourceHandle": "Q0",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "counter1",
          "target": "probe_q1",
          "sourceHandle": "Q1",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e5",
          "source": "counter1",
          "target": "probe_q2",
          "sourceHandle": "Q2",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e6",
          "source": "counter1",
          "target": "probe_q3",
          "sourceHandle": "Q3",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  },
  "d_flip_flop_divider": {
    "id": "d_flip_flop_divider",
    "name": "D Flip-Flop Frequency Divider (÷2)",
    "category": "digital",
    "description": "Edge-triggered D Flip-Flop configured with inverted output Qbar fed back to input D, creating an exact divide-by-two frequency divider.",
    "difficulty": "Beginner",
    "tags": [
      "Digital",
      "Sequential",
      "Flip-Flop",
      "Frequency Divider"
    ],
    "theory": {
      "overview": "On each rising clock edge, the flip-flop latches the inverted state Qbar into Q, inverting the output every clock cycle and dividing the clock frequency by 2.",
      "formulas": [
        "f_{out} = \\frac{f_{clk}}{2} = \\frac{10\\text{ Hz}}{2} = 5.0\\text{ Hz}"
      ],
      "expectedResults": "Clock probe toggles at 10Hz, while Q output probe toggles at exactly 5Hz.",
      "suggestedExperiments": [
        "Cascade a second D flip-flop to achieve a divide-by-four (÷4) frequency divider."
      ]
    },
    "data": {
      "components": {
        "clk1": {
          "id": "clk1",
          "kind": "clock_source",
          "label": "Clock (10Hz)",
          "params": {
            "pulsePeriod": 0.1,
            "dutyCycle": 50
          }
        },
        "dff1": {
          "id": "dff1",
          "kind": "ff_d",
          "label": "D Flip-Flop",
          "params": {}
        },
        "probe_clk": {
          "id": "probe_clk",
          "kind": "digital_output",
          "label": "Probe CLK (10Hz)",
          "params": {}
        },
        "probe_q": {
          "id": "probe_q",
          "kind": "digital_output",
          "label": "Probe Q (5Hz ÷2)",
          "params": {}
        }
      },
      "nodes": [
        {
          "id": "clk1",
          "type": "customComponent",
          "position": {
            "x": 80,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "clk1",
            "kind": "clock_source",
            "label": "Clock (10Hz)",
            "params": {
              "pulsePeriod": 0.1,
              "dutyCycle": 50
            }
          }
        },
        {
          "id": "dff1",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "dff1",
            "kind": "ff_d",
            "label": "D Flip-Flop",
            "params": {}
          }
        },
        {
          "id": "probe_clk",
          "type": "customComponent",
          "position": {
            "x": 360,
            "y": 40
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "probe_clk",
            "kind": "digital_output",
            "label": "Probe CLK (10Hz)",
            "params": {}
          }
        },
        {
          "id": "probe_q",
          "type": "customComponent",
          "position": {
            "x": 620,
            "y": 200
          },
          "width": 175,
          "height": 105,
          "data": {
            "componentId": "probe_q",
            "kind": "digital_output",
            "label": "Probe Q (5Hz ÷2)",
            "params": {}
          }
        }
      ],
      "edges": [
        {
          "id": "e1",
          "source": "clk1",
          "target": "dff1",
          "sourceHandle": "out",
          "targetHandle": "CLK",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e2",
          "source": "clk1",
          "target": "probe_clk",
          "sourceHandle": "out",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e3",
          "source": "dff1",
          "target": "dff1",
          "sourceHandle": "Qbar",
          "targetHandle": "D",
          "type": "circuitEdge",
          "animated": true
        },
        {
          "id": "e4",
          "source": "dff1",
          "target": "probe_q",
          "sourceHandle": "Q",
          "targetHandle": "in",
          "type": "circuitEdge",
          "animated": true
        }
      ]
    }
  }
};
