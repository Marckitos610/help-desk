package com.helpdesk.application.port.out;

import java.time.OffsetDateTime;

public interface ClockPort {
    OffsetDateTime now();
}

