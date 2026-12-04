package com.example.demo.economy;

import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
class KrachService {
    private static final Set<Integer> STAKES = Set.of(10, 20, 50, 100);
    private static final Set<Integer> RED = Set.of(1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36);
    private static final List<String> SYMBOLS = List.of("🏠", "📉", "🐻", "🏦", "🪙", "💀");
    private static final List<Integer> TRIPLE = List.of(6, 8, 5, 12, 15, 25);
    private static final List<String> RANKS = List.of("A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K");
    private static final List<String> SUITS = List.of("♠", "♥", "♦", "♣");

    private final SecureRandom random = new SecureRandom();
    private final EconomyService economy;
    private final KrachRepository repository;

    KrachService(EconomyService economy, KrachRepository repository) {
        this.economy = economy;
        this.repository = repository;
    }

    @Transactional
    Round play(String username, UUID id, Command command) {
        var account = economy.lockAccount(username);
        var result = repository.result(account, id).orElseGet(() -> {
            var next = switch (command.action() == null ? "" : command.action()) {
                case "roulette" -> roulette(account, stake(username, command.stake()), command.bet(), command.number());
                case "slots" -> slots(account, stake(username, command.stake()));
                case "deal", "hit", "stand" -> blackjack(username, account, command);
                default -> throw badRequest();
            };
            repository.record(account, id, next);
            return next;
        });
        return new Round(result, economy.wallet(username));
    }

    @Transactional
    Round blackjack(String username) {
        var account = economy.lockAccount(username);
        return new Round(repository.hand(account).map(this::publicHand).orElse(null), economy.wallet(username));
    }

    private int stake(String username, Integer stake) {
        if (stake == null || !STAKES.contains(stake)) throw badRequest();
        if (economy.wallet(username).balance() < stake) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Solde insuffisant.");
        }
        return stake;
    }

    private Result roulette(UUID account, int stake, String bet, Integer number) {
        int result = random.nextInt(37);
        boolean won = switch (bet == null ? "" : bet) {
            case "straight" -> {
                if (number == null || number < 0 || number > 36) throw badRequest();
                yield number == result;
            }
            case "red" -> RED.contains(result);
            case "black" -> result > 0 && !RED.contains(result);
            case "even" -> result > 0 && result % 2 == 0;
            case "odd" -> result % 2 == 1;
            case "low" -> result > 0 && result <= 18;
            case "high" -> result >= 19;
            default -> throw badRequest();
        };
        int payout = won ? stake * ("straight".equals(bet) ? 36 : 2) : 0;
        repository.adjust(account, payout - stake);
        return new Result(List.of(Integer.toString(result)), payout - stake, null, null);
    }

    private Result slots(UUID account, int stake) {
        var reels = random.ints(3, 0, SYMBOLS.size()).boxed().toList();
        var distinct = reels.stream().distinct().count();
        int multiplier = distinct == 1 ? TRIPLE.get(reels.getFirst()) : distinct == 2 ? 2 : 0;
        int net = stake * (multiplier - 1);
        repository.adjust(account, net);
        return new Result(reels.stream().map(SYMBOLS::get).toList(), net, null, null);
    }

    private Result blackjack(String username, UUID account, Command command) {
        var previous = repository.hand(account).orElse(null);
        Hand hand;
        if ("deal".equals(command.action())) {
            if (previous != null && previous.active()) throw conflict();
            int bet = stake(username, command.stake());
            var deck = new ArrayList<Integer>();
            for (int card = 0; card < 52; card++) deck.add(card);
            Collections.shuffle(deck, random);
            var player = new ArrayList<>(List.of(deck.removeLast(), deck.removeLast()));
            var dealer = new ArrayList<>(List.of(deck.removeLast(), deck.removeLast()));
            boolean natural = score(player) == 21;
            boolean houseNatural = score(dealer) == 21;
            boolean active = !natural && !houseNatural;
            int payout = natural ? (houseNatural ? bet : bet * 5 / 2) : 0;
            repository.adjust(account, payout - bet);
            hand = new Hand(deck, player, dealer, bet, active, payout);
        } else {
            if (previous == null || !previous.active()) throw conflict();
            var deck = new ArrayList<>(previous.deck());
            var player = new ArrayList<>(previous.player());
            var dealer = new ArrayList<>(previous.dealer());
            boolean hit = "hit".equals(command.action());
            if (hit) player.add(deck.removeLast());
            int score = score(player);
            boolean active = hit && score < 21;
            int payout = 0;
            if (!active && score <= 21) {
                while (score(dealer) < 17) dealer.add(deck.removeLast());
                int house = score(dealer);
                payout = house > 21 || score > house ? previous.bet() * 2 : score == house ? previous.bet() : 0;
            }
            repository.adjust(account, payout);
            hand = new Hand(deck, player, dealer, previous.bet(), active, payout);
        }
        repository.saveHand(account, hand);
        return publicHand(hand);
    }

    private Result publicHand(Hand hand) {
        var visible = hand.active() ? hand.dealer().subList(0, 1) : hand.dealer();
        return new Result(hand.player().stream().map(KrachService::label).toList(),
                hand.payout() - hand.bet(), visible.stream().map(KrachService::label).toList(), hand.active());
    }

    private static String label(int card) {
        return RANKS.get(card % 13) + SUITS.get(card / 13);
    }

    private static int score(List<Integer> cards) {
        int total = 0;
        int aces = 0;
        for (int card : cards) {
            int rank = card % 13;
            total += rank == 0 ? 11 : Math.min(10, rank + 1);
            if (rank == 0) aces++;
        }
        while (total > 21 && aces-- > 0) total -= 10;
        return total;
    }

    private static ResponseStatusException badRequest() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mise ou action inconnue.");
    }

    private static ResponseStatusException conflict() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "État de la main modifié.");
    }

    record Command(String action, Integer stake, String bet, Integer number) {}
    record Hand(List<Integer> deck, List<Integer> player, List<Integer> dealer, int bet, boolean active, int payout) {}
    record Result(List<String> values, int net, List<String> dealer, Boolean active) {}
    record Round(Result result, Wallet wallet) {}
}
