import { CommonModule } from '@angular/common';
import { Component, Pipe, PipeTransform } from '@angular/core';


@Pipe({
    name: 'memberSearch',
    standalone: true
})
export class MemberSearchPipe implements PipeTransform {
    transform(kids: any[], searchTerm: string): any[] {
        if (!searchTerm) return kids;
        return kids.filter(kid => kid.name.toLowerCase().includes(searchTerm.toLowerCase()));
    }
}
@Component({
  selector: 'app-attendance',standalone: true,
	imports: [CommonModule, MemberSearchPipe],
  templateUrl: './attendance.html',
  styleUrls: ['./attendance.css']
})
export class Attendance {
	selectedClass: string = 'all';
	selectedGroup: string = 'all';
    searchTerm: string = '';

	classes = [
		{
			name: 'Natation',
			groups: [
				{
					name: 'A',
					kids: [
						{ name: 'Alice', subscription: '8 séances', seances: Array(8).fill(null).map(() => ({ present: false })) },
						{ name: 'Ben', subscription: '4 séances', seances: Array(4).fill(null).map(() => ({ present: false })) }
					]
				},
				{
					name: 'B',
					kids: [
						{ name: 'Chloe', subscription: '8 séances', seances: Array(8).fill(null).map(() => ({ present: false })) },
						{ name: 'David', subscription: '4 séances', seances: Array(4).fill(null).map(() => ({ present: false })) }
					]
				},
				{
					name: 'C',
					kids: [
						{ name: 'Eva', subscription: '8 séances', seances: Array(8).fill(null).map(() => ({ present: false })) }
					]
				}
			]
		},
		{
			name: 'Yoga',
			groups: [
				{
					name: 'A',
					kids: [
						{ name: 'Nina', subscription: '8 séances', seances: Array(8).fill(null).map(() => ({ present: false })) }
					]
				},
				{
					name: 'B',
					kids: [
						{ name: 'Omar', subscription: '4 séances', seances: Array(4).fill(null).map(() => ({ present: false })) }
					]
				}
			]
		},
		{
			name: 'Accès Piscine',
			groups: [
				{
					name: 'A',
					kids: [
						{ name: 'Sam', subscription: '8 séances', seances: Array(8).fill(null).map(() => ({ present: false })) }
					]
				}
			]
		},
		{
			name: 'Natation Adulte',
			groups: [
				{
					name: 'A',
					kids: [
						{ name: 'Paul', subscription: '8 séances', seances: Array(8).fill(null).map(() => ({ present: false })) },
						{ name: 'Marie', subscription: '4 séances', seances: Array(4).fill(null).map(() => ({ present: false })) }
					]
				}
			]
		}
	];
seanceType: any;

	get filteredGroups() {
		let classObj = this.selectedClass === 'all'
			? this.classes[0]
			: this.classes.find(c => c.name.toLowerCase().replace(/ /g, '') === this.selectedClass.toLowerCase().replace(/ /g, ''));
		if (!classObj) return [];
		if (this.selectedGroup === 'all') return classObj.groups;
		return classObj.groups.filter(g => g.name === this.selectedGroup);
	}

	filterByClass(className: string) {
		this.selectedClass = className;
		this.selectedGroup = 'all';
	}

	filterByGroup(groupName: string) {
		this.selectedGroup = groupName;
	}

	toggleSeance(group: any, kid: any, seanceIndex: number) {
		kid.seances[seanceIndex].present = !kid.seances[seanceIndex].present;
	}
}
