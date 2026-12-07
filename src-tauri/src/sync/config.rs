use std::time::Duration;

pub struct SyncScheduleConfig {
    pub foreground_poll: Duration,
    pub background_poll: Duration,
    pub focus_stale: Duration,
    pub tick: Duration,
}

pub const CONFIG: SyncScheduleConfig = SyncScheduleConfig {
    foreground_poll: Duration::from_secs(60),
    background_poll: Duration::from_secs(300),
    focus_stale: Duration::from_secs(15),
    tick: Duration::from_secs(1),
};
