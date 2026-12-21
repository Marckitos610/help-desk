package com.helpdesk.infrastructure.config;

import com.helpdesk.application.port.out.ClockPort;
import java.time.Clock;
import java.time.OffsetDateTime;
import org.springframework.stereotype.Component;

@Component
public class SpringClockAdapter implements ClockPort {

    private final Clock clock;

    public SpringClockAdapter(Clock clock) {
        this.clock = clock;
    }

    @Override
    public OffsetDateTime now() {
        return OffsetDateTime.now(clock);
    }
}

