import { expect } from "chai";
import { network } from "hardhat";

const { ethers, networkHelpers } = await network.create();

const DEFAULT_CANDIDATES = ["Nguyen Van A", "Tran Thi B", "Le Van C"];

async function deployVotingFixture() {
  const [owner, voter1, voter2, voter3] = await ethers.getSigners();
  const voting = await ethers.deployContract("Voting", [DEFAULT_CANDIDATES]);

  return { voting, owner, voter1, voter2, voter3 };
}

async function deployEmptyVotingFixture() {
  const [owner, voter1] = await ethers.getSigners();
  const voting = await ethers.deployContract("Voting", [[]]);

  return { voting, owner, voter1 };
}

describe("Voting Smart Contract", function () {
  describe("1. Khởi tạo hợp đồng (Deployment & Initialization)", function () {
    it("Khởi tạo đúng danh sách 3 ứng cử viên mặc định với số phiếu ban đầu bằng 0", async function () {
      const { voting } = await networkHelpers.loadFixture(deployVotingFixture);

      expect(await voting.candidatesCount()).to.equal(3n);

      const allCandidates = await voting.getAllCandidates();
      expect(allCandidates).to.have.lengthOf(3);

      DEFAULT_CANDIDATES.forEach((expectedName, index) => {
        const candidate = allCandidates[index];
        expect(candidate.id).to.equal(BigInt(index + 1));
        expect(candidate.name).to.equal(expectedName);
        expect(candidate.voteCount).to.equal(0n);
      });
    });

    it("Truy vấn trực tiếp từng ứng cử viên qua mapping/array candidates(index) khớp với getAllCandidates()", async function () {
      const { voting } = await networkHelpers.loadFixture(deployVotingFixture);

      for (let i = 0; i < DEFAULT_CANDIDATES.length; i++) {
        const candidate = await voting.candidates(BigInt(i));
        expect(candidate.id).to.equal(BigInt(i + 1));
        expect(candidate.name).to.equal(DEFAULT_CANDIDATES[i]);
        expect(candidate.voteCount).to.equal(0n);
      }
    });

    it("Trạng thái ban đầu hasVoted của mọi địa chỉ ví đều là false", async function () {
      const { voting, owner, voter1, voter2, voter3 } =
        await networkHelpers.loadFixture(deployVotingFixture);

      for (const signer of [owner, voter1, voter2, voter3]) {
        expect(await voting.hasVoted(signer.address)).to.equal(false);
      }
    });

    it("Hỗ trợ khởi tạo với danh sách rỗng và từ chối mọi phiếu bầu không hợp lệ", async function () {
      const { voting, voter1 } = await networkHelpers.loadFixture(
        deployEmptyVotingFixture,
      );

      expect(await voting.candidatesCount()).to.equal(0n);
      expect(await voting.getAllCandidates()).to.have.lengthOf(0);

      await expect(voting.connect(voter1).vote(1n)).to.be.revertedWith(
        "Ung cu vien khong hop le!",
      );
    });
  });

  describe("2. Nghiệp vụ bỏ phiếu (Voting Flow)", function () {
    it("Bỏ phiếu hợp lệ làm tăng voteCount của ứng cử viên thêm 1 và đánh dấu hasVoted = true", async function () {
      const { voting, voter1 } = await networkHelpers.loadFixture(
        deployVotingFixture,
      );

      await voting.connect(voter1).vote(1n);

      const allCandidates = await voting.getAllCandidates();
      expect(allCandidates[0].voteCount).to.equal(1n);
      expect(allCandidates[1].voteCount).to.equal(0n);
      expect(allCandidates[2].voteCount).to.equal(0n);
      expect(await voting.hasVoted(voter1.address)).to.equal(true);
    });

    it("Nhiều ví khác nhau bỏ phiếu độc lập sẽ cộng dồn số phiếu chính xác", async function () {
      const { voting, voter1, voter2, voter3 } =
        await networkHelpers.loadFixture(deployVotingFixture);

      await voting.connect(voter1).vote(1n); // Nguyen Van A -> 1
      await voting.connect(voter2).vote(2n); // Tran Thi B -> 1
      await voting.connect(voter3).vote(1n); // Nguyen Van A -> 2

      const allCandidates = await voting.getAllCandidates();
      expect(allCandidates[0].voteCount).to.equal(2n);
      expect(allCandidates[1].voteCount).to.equal(1n);
      expect(allCandidates[2].voteCount).to.equal(0n);

      expect(await voting.hasVoted(voter1.address)).to.equal(true);
      expect(await voting.hasVoted(voter2.address)).to.equal(true);
      expect(await voting.hasVoted(voter3.address)).to.equal(true);
    });
  });

  describe("3. Chống bỏ phiếu 2 lần & Kiểm tra hợp lệ (Security & Validation)", function () {
    it("Chặn (revert) khi cùng một ví cố tình bỏ phiếu lần 2 cho cùng một ứng cử viên", async function () {
      const { voting, voter1 } = await networkHelpers.loadFixture(
        deployVotingFixture,
      );

      await voting.connect(voter1).vote(1n);

      await expect(voting.connect(voter1).vote(1n)).to.be.revertedWith(
        "Ban da thuc hien bo phieu roi!",
      );

      // Số phiếu vẫn được bảo toàn là 1
      const candidate1 = await voting.candidates(0n);
      expect(candidate1.voteCount).to.equal(1n);
    });

    it("Chặn (revert) khi cùng một ví cố tình bỏ phiếu lần 2 cho ứng cử viên khác", async function () {
      const { voting, voter1 } = await networkHelpers.loadFixture(
        deployVotingFixture,
      );

      await voting.connect(voter1).vote(1n);

      await expect(voting.connect(voter1).vote(2n)).to.be.revertedWith(
        "Ban da thuc hien bo phieu roi!",
      );

      const allCandidates = await voting.getAllCandidates();
      expect(allCandidates[0].voteCount).to.equal(1n);
      expect(allCandidates[1].voteCount).to.equal(0n);
    });

    it("Từ chối candidateId = 0 và không làm mất quyền bỏ phiếu của ví", async function () {
      const { voting, voter1 } = await networkHelpers.loadFixture(
        deployVotingFixture,
      );

      await expect(voting.connect(voter1).vote(0n)).to.be.revertedWith(
        "Ung cu vien khong hop le!",
      );

      expect(await voting.hasVoted(voter1.address)).to.equal(false);

      // Sau khi bị từ chối mã sai, ví vẫn có thể bỏ phiếu hợp lệ bình thường
      await voting.connect(voter1).vote(3n);
      expect(await voting.hasVoted(voter1.address)).to.equal(true);
      expect((await voting.candidates(2n)).voteCount).to.equal(1n);
    });

    it("Từ chối candidateId vượt quá candidatesCount và giữ nguyên trạng thái hợp đồng", async function () {
      const { voting, voter1 } = await networkHelpers.loadFixture(
        deployVotingFixture,
      );

      await expect(voting.connect(voter1).vote(4n)).to.be.revertedWith(
        "Ung cu vien khong hop le!",
      );
      await expect(voting.connect(voter1).vote(999n)).to.be.revertedWith(
        "Ung cu vien khong hop le!",
      );

      expect(await voting.hasVoted(voter1.address)).to.equal(false);
    });
  });

  describe("4. Phát & Lắng nghe sự kiện Voted (Events & Real-time Listener)", function () {
    it("Phát đúng sự kiện Voted(voter, candidateId) khi bỏ phiếu thành công", async function () {
      const { voting, voter1, voter2 } = await networkHelpers.loadFixture(
        deployVotingFixture,
      );

      await expect(voting.connect(voter1).vote(1n))
        .to.emit(voting, "Voted")
        .withArgs(voter1.address, 1n);

      await expect(voting.connect(voter2).vote(3n))
        .to.emit(voting, "Voted")
        .withArgs(voter2.address, 3n);
    });

    it("Không phát sự kiện Voted khi giao dịch bị revert (vote lần 2 hoặc mã ứng viên sai)", async function () {
      const { voting, voter1 } = await networkHelpers.loadFixture(
        deployVotingFixture,
      );
      const fromBlock = await ethers.provider.getBlockNumber();

      await voting.connect(voter1).vote(2n);

      await expect(voting.connect(voter1).vote(2n)).to.be.revertedWith(
        "Ban da thuc hien bo phieu roi!",
      );
      await expect(voting.connect(voter1).vote(0n)).to.be.revertedWith(
        "Ban da thuc hien bo phieu roi!",
      );

      const events = await voting.queryFilter(
        voting.filters.Voted(),
        fromBlock,
        "latest",
      );
      expect(events).to.have.lengthOf(1);
      expect(events[0].args.voter).to.equal(voter1.address);
      expect(events[0].args.candidateId).to.equal(2n);
    });

    it("Lắng nghe sự kiện Voted trực tiếp theo thời gian thực (contract.on) và tự động cập nhật bộ đếm phiếu", async function () {
      const { voting, voter1, voter2 } = await networkHelpers.loadFixture(
        deployVotingFixture,
      );

      const receivedEvents: Array<{ voter: string; candidateId: bigint }> = [];
      const liveVoteCounts = new Map<bigint, bigint>([
        [1n, 0n],
        [2n, 0n],
        [3n, 0n],
      ]);

      let resolveAllReceived!: () => void;
      const allEventsReceived = new Promise<void>((resolve, reject) => {
        const timer = setTimeout(() => {
          reject(
            new Error(
              `Timeout chờ sự kiện Voted real-time (đã nhận ${receivedEvents.length}/2)`,
            ),
          );
        }, 5000);

        resolveAllReceived = () => {
          clearTimeout(timer);
          resolve();
        };
      });

      const votedEvent = voting.getEvent("Voted");
      const handleVoted = (voter: string, candidateId: bigint) => {
        receivedEvents.push({ voter, candidateId });
        liveVoteCounts.set(
          candidateId,
          (liveVoteCounts.get(candidateId) ?? 0n) + 1n,
        );
        if (receivedEvents.length === 2) {
          resolveAllReceived();
        }
      };

      await voting.on(votedEvent, handleVoted);

      try {
        await (await voting.connect(voter1).vote(1n)).wait();
        await (await voting.connect(voter2).vote(2n)).wait();

        await allEventsReceived;

        expect(receivedEvents).to.deep.equal([
          { voter: voter1.address, candidateId: 1n },
          { voter: voter2.address, candidateId: 2n },
        ]);

        // Đối chiếu bộ đếm cập nhật tự động từ listener khớp 100% trạng thái trên chuỗi khối
        const onChainCandidates = await voting.getAllCandidates();
        for (const candidate of onChainCandidates) {
          expect(liveVoteCounts.get(candidate.id)).to.equal(
            candidate.voteCount,
          );
        }
      } finally {
        await voting.off(votedEvent, handleVoted);
      }
    });

    it("Truy vấn và lọc lịch sử sự kiện Voted theo địa chỉ ví (indexed voter) khớp tổng số phiếu on-chain", async function () {
      const { voting, voter1, voter2, voter3 } =
        await networkHelpers.loadFixture(deployVotingFixture);
      const deploymentBlock = await ethers.provider.getBlockNumber();

      await voting.connect(voter1).vote(1n);
      await voting.connect(voter2).vote(1n);
      await voting.connect(voter3).vote(3n);

      // Lọc toàn bộ sự kiện Voted
      const allEvents = await voting.queryFilter(
        voting.filters.Voted(),
        deploymentBlock,
        "latest",
      );
      expect(allEvents).to.have.lengthOf(3);

      // Lọc riêng theo địa chỉ indexed voter2
      const voter2Events = await voting.queryFilter(
        voting.filters.Voted(voter2.address),
        deploymentBlock,
        "latest",
      );
      expect(voter2Events).to.have.lengthOf(1);
      expect(voter2Events[0].args.voter).to.equal(voter2.address);
      expect(voter2Events[0].args.candidateId).to.equal(1n);

      // Tổng hợp số phiếu từ các sự kiện phải trùng khớp hoàn toàn với tổng voteCount on-chain
      const candidates = await voting.getAllCandidates();
      const totalVotesOnChain = candidates.reduce(
        (sum, c) => sum + c.voteCount,
        0n,
      );
      expect(totalVotesOnChain).to.equal(BigInt(allEvents.length));
    });
  });
});
