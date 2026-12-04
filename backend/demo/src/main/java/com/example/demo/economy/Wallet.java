package com.example.demo.economy;

import java.util.List;

public record Wallet(long balance, long version, String outfit, String vehicle, List<String> owned) {
}
