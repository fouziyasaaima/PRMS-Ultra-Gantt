# PRMS Ultra Gantt — Orbital Command UI

This version redesigns the workspace around three compact command surfaces:

1. Left icon rail
   - Starts collapsed at icon-only width.
   - Clicking a rail icon expands the rail.
   - Expansion is animated and reveals contextual navigation/intelligence.

2. Header command surface
   - Compact PRMS context and live EID state.
   - Search remains available in the header.
   - Command Centre and Activity Pulse icons open animated popovers.
   - Sign-out remains available.

3. Floating Command Dock
   - Starts as a single command button at the bottom.
   - Clicking it expands into Day / Week / Month / Network / Optimize / Inspector actions.
   - It floats above the workspace instead of pushing Gantt content.

The existing PRMS Gantt data model, dependency behavior, resize behavior, BFF/API architecture,
authentication, and API_URL-based server-side PRMS calls are preserved.

PRMS API base URL remains server-side via:
PRMS_API_URL

No NEXT_PUBLIC_PRMS_API_URL is introduced.
