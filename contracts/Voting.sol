// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract Voting {
    // Struct khai báo ứng cử viên
    struct Candidate {
        uint256 id;
        string name;
        uint256 voteCount;
    }

    // Danh sách ứng cử viên
    Candidate[] public candidates;

    // Mapping lưu danh sách ví đã bỏ phiếu (ngăn chặn bỏ phiếu 2 lần)
    mapping(address => bool) public hasVoted;

    uint256 public candidatesCount;

    // Event bắn ra khi có người bỏ phiếu
    event Voted(address indexed voter, uint256 candidateId);

    // Khởi tạo danh sách ứng cử viên mặc định khi deploy
    constructor(string[] memory _candidateNames) {
        for (uint256 i = 0; i < _candidateNames.length; i++) {
            addCandidate(_candidateNames[i]);
        }
    }

    function addCandidate(string memory _name) private {
        candidatesCount++;
        candidates.push(Candidate(candidatesCount, _name, 0));
    }

    // Hàm vote(candidateId) để bầu chọn
    function vote(uint256 _candidateId) public {
        require(!hasVoted[msg.sender], "Ban da thuc hien bo phieu roi!");
        require(_candidateId > 0 && _candidateId <= candidatesCount, "Ung cu vien khong hop le!");

        hasVoted[msg.sender] = true;
        candidates[_candidateId - 1].voteCount++;

        emit Voted(msg.sender, _candidateId);
    }

    // Lấy toàn bộ danh sách ứng cử viên
    function getAllCandidates() public view returns (Candidate[] memory) {
        return candidates;
    }
}